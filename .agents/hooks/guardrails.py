#!/usr/bin/env python3
"""Deterministic PreToolUse security guardrails for Antigravity App."""

import json
import os
import re
import subprocess
import sys

ALLOWED_ENV_TEMPLATES = {
    ".env.example",
    ".env.sample",
    ".env.template",
}

BLOCKED_ENV_NAMES = {
    ".env",
    ".env.local",
}

SECRET_PATTERNS = (
    (
        "chave privada",
        re.compile(r"-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----"),
    ),
    (
        "AWS Access Key ID",
        re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    ),
    (
        "GitHub Personal Access Token",
        re.compile(r"\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{22,})\b"),
    ),
    (
        "Google API Key",
        re.compile(r"\bAIza[0-9A-Za-z\-_]{35}\b"),
    ),
    (
        "Slack Token",
        re.compile(r"\bxox[baprs]-[0-9A-Za-z\-]{10,}\b"),
    ),
)

DESTRUCTIVE_RM_RE = re.compile(
    r"(?:^|[;&|]\s*)rm\s+"
    r"(?:-[a-zA-Z]*(?:r[a-zA-Z]*f|f[a-zA-Z]*r)[a-zA-Z]*|--recursive\s+--force|--force\s+--recursive)\s+"
    r"(?:/\*?(?:$|\s)|~(?:/\*?)?(?:$|\s)|\$HOME(?:/\*?)?(?:$|\s))"
)

FORCE_PUSH_RE = re.compile(
    r"\bgit\s+push\b[^\n;&|]*(?:--force(?!-with-lease)|-f)(?:\s|$)[^\n;&|]*\b(?:main|master)\b"
    r"|\bgit\s+push\b[^\n;&|]*\b(?:main|master)\b[^\n;&|]*(?:--force(?!-with-lease)|-f)(?:\s|$)"
)

GIT_COMMIT_RE = re.compile(r"(?:^|[;&|\s])git\s+(?:-C\s+\S+\s+)?commit\b")


def allow() -> dict:
    return {"decision": "allow"}


def deny(reason: str) -> dict:
    return {"decision": "deny", "reason": reason}


def is_blocked_env_file(path: str) -> bool:
    basename = os.path.basename(path.strip())
    if basename in ALLOWED_ENV_TEMPLATES:
        return False
    return basename in BLOCKED_ENV_NAMES


def find_secret(text: str) -> str | None:
    if not text:
        return None
    for label, pattern in SECRET_PATTERNS:
        if pattern.search(text):
            return label
    return None


def check_staged_commit(cwd: str) -> dict | None:
    if not cwd or not os.path.isdir(cwd):
        return None

    try:
        names_proc = subprocess.run(
            ["git", "-C", cwd, "diff", "--cached", "--name-only"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return None

    if names_proc.returncode == 0:
        for file_path in names_proc.stdout.splitlines():
            if is_blocked_env_file(file_path):
                return deny(
                    f"Bloqueado: arquivo sensível '{file_path}' está no stage do git commit."
                )

    try:
        diff_proc = subprocess.run(
            ["git", "-C", cwd, "diff", "--cached", "--unified=0"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return None

    if diff_proc.returncode == 0:
        added_lines = [
            line[1:]
            for line in diff_proc.stdout.splitlines()
            if line.startswith("+") and not line.startswith("+++")
        ]
        secret_label = find_secret("\n".join(added_lines))
        if secret_label:
            return deny(
                f"Bloqueado: possível segredo ({secret_label}) detectado nas alterações em stage."
            )

    return None


def check_run_command(args: dict, cwd: str) -> dict:
    cmd = str(args.get("CommandLine", ""))
    if not cmd:
        return allow()

    if DESTRUCTIVE_RM_RE.search(cmd):
        return deny(
            "Bloqueado: remoção recursiva forçada em raiz (/), ~ ou $HOME não é permitida."
        )

    if FORCE_PUSH_RE.search(cmd):
        return deny(
            "Bloqueado: git push --force/-f para branch protegida (main/master) não é permitido."
        )

    if GIT_COMMIT_RE.search(cmd):
        staged_result = check_staged_commit(cwd)
        if staged_result is not None:
            return staged_result

    return allow()


def check_file_mutation(args: dict) -> dict:
    path = str(args.get("Path", ""))
    if is_blocked_env_file(path):
        return deny(
            f"Bloqueado: escrita direta em '{os.path.basename(path)}' não é permitida; use .env.example."
        )

    normalized_path = path.replace("\\", "/")
    if normalized_path.endswith("/hooks/guardrails.py") or normalized_path == "hooks/guardrails.py":
        return allow()

    content = str(args.get("Content", "") or args.get("Replacement", ""))
    secret_label = find_secret(content)
    if secret_label:
        return deny(
            f"Bloqueado: possível segredo ({secret_label}) detectado no conteúdo a gravar."
        )

    return allow()


def evaluate(payload: dict) -> dict:
    tool_call = payload.get("toolCall")
    if not isinstance(tool_call, dict):
        return allow()

    name = str(tool_call.get("name", ""))
    args = tool_call.get("args")
    if not isinstance(args, dict):
        args = {}

    if name == "run_command":
        return check_run_command(args, str(payload.get("cwd", "")))

    if name in ("write_file", "edit_file"):
        return check_file_mutation(args)

    return allow()


def main() -> int:
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps(allow()))
        return 0

    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        print(json.dumps(allow()))
        return 0

    if not isinstance(payload, dict):
        print(json.dumps(allow()))
        return 0

    print(json.dumps(evaluate(payload)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
