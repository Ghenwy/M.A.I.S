#!/usr/bin/env python3
"""
Install Commit Quality Gate Hook - MAIS+ Framework v1.0.0

Script para instalar el quality gate como hook de git.
Uso: python install_hook.py [--uninstall]
"""

import io
import os
import shutil
import sys
from pathlib import Path

# Configurar encoding UTF-8 para Windows
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")


def get_hook_path() -> Path:
    """Obtiene la ruta al directorio de hooks de git.

    Returns:
        Path al directorio .git/hooks
    """
    # Buscar el directorio .git
    current = Path.cwd()
    while current != current.parent:
        if (current / ".git").is_dir():
            return current / ".git" / "hooks"
        current = current.parent

    raise RuntimeError("Not in a git repository (or any of the parent directories)")


def get_script_path() -> Path:
    """Obtiene la ruta al script del quality gate.

    Returns:
        Path al script commit_quality_gate.py
    """
    return Path(__file__).parent / "commit_quality_gate.py"


def install_hook() -> int:
    """Instala el hook commit-msg.

    Returns:
        0 si éxito, 1 si error
    """
    try:
        hook_dir = get_hook_path()
        script_path = get_script_path()
        hook_path = hook_dir / "commit-msg"

        # Verificar que el script existe
        if not script_path.exists():
            print(f"❌ Error: Quality gate script not found: {script_path}", file=sys.stderr)
            return 1

        # Crear directorio hooks si no existe
        hook_dir.mkdir(parents=True, exist_ok=True)

        # Copiar script (o crear symlink en Unix)
        if os.name == "nt":  # Windows
            shutil.copy2(script_path, hook_path)
        else:  # Unix/Linux/Mac
            # Intentar crear symlink, si falla hacer copia
            try:
                if hook_path.exists():
                    hook_path.unlink()
                hook_path.symlink_to(script_path)
            except (OSError, NotImplementedError):
                shutil.copy2(script_path, hook_path)

        # Hacer ejecutable
        hook_path.chmod(0o755)

        print("✅ Commit quality gate installed successfully!")
        print(f"   Hook: {hook_path}")
        print("\n📋 Validations:")
        print("   • Conventional commit format (type: subject or type(scope): subject)")
        print("   • Subject length: 10-72 characters")
        print("   • Body line length: max 72 characters")
        print("   • No forbidden patterns (wip, tmp, xxxxx, etc.)")
        print('\n💡 Try: git commit -m "feat: add new feature"')
        return 0

    except RuntimeError as e:
        print(f"❌ Error: {e}", file=sys.stderr)
        return 1
    except OSError as e:
        print(f"❌ Error installing hook: {e}", file=sys.stderr)
        return 1


def uninstall_hook() -> int:
    """Desinstala el hook commit-msg.

    Returns:
        0 si éxito, 1 si error
    """
    try:
        hook_dir = get_hook_path()
        hook_path = hook_dir / "commit-msg"

        if hook_path.exists():
            hook_path.unlink()
            print("✅ Commit quality gate uninstalled successfully!")
        else:
            print("⚠️  Hook not installed (nothing to remove)")

        return 0

    except RuntimeError as e:
        print(f"❌ Error: {e}", file=sys.stderr)
        return 1
    except OSError as e:
        print(f"❌ Error uninstalling hook: {e}", file=sys.stderr)
        return 1


def main() -> int:
    """Función principal.

    Returns:
        Código de salida
    """
    if "--uninstall" in sys.argv or "-u" in sys.argv:
        return uninstall_hook()
    elif "--help" in sys.argv or "-h" in sys.argv:
        print("Commit Quality Gate Installer - MAIS+ Framework")
        print("\nUsage:")
        print("  python install_hook.py         Install the hook")
        print("  python install_hook.py -u      Uninstall the hook")
        print("  python install_hook.py -h      Show this help")
        print("\nAfter installation, the hook will validate every commit message.")
        return 0
    else:
        return install_hook()


if __name__ == "__main__":
    sys.exit(main())
