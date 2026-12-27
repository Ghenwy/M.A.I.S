---
name: mais_webOS
description: "Arranca el entorno de desarrollo de WebOS (servidor propio con Vite dentro, puerto 5173) y comprueba que responde. /mais_webOS [--test] [--build]."
argument-hint: "[--test] [--build]"
---

# /mais_webOS

Arranca WebOS en local. Arquitectura, apps y servicios: `webos/CLAUDE.md`.

1. Dependencias. El repo es un workspace de pnpm con un unico lockfile en la raiz; no uses npm dentro de `webos/`.

```bash
test -d webos/node_modules || pnpm install --frozen-lockfile
```

En Linux, `node-pty` se compila al instalar: si falla, falta `build-essential` (make, gcc, g++). Dilo y para.

2. Solo si se pidio en `$ARGUMENTS`:

```bash
pnpm --filter ./webos run test:run   # --test
pnpm --filter ./webos run build      # --build
```

Si alguno falla, muestra la salida y para: no arranques el servidor.

3. Si el puerto ya responde, no lances otro servidor:

```bash
curl -sf -o /dev/null http://localhost:5173 && echo RUNNING
```

4. Si no, arranca el servidor de WebOS en segundo plano (`run_in_background`), nunca en primer plano: no termina.

```bash
pnpm --filter ./webos run dev
```

5. Criterio de OK: en menos de 30 s `curl -sf -o /dev/null http://localhost:5173` sale con 0. Si no, lee la salida del proceso en segundo plano y muestra el error.

Devuelve: URL (`http://localhost:5173`), si el servidor estaba ya en marcha o lo has arrancado, y el resultado de `--test` o `--build` si se pidieron. Para detenerlo, para el proceso en segundo plano que arrancaste.
