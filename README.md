# Placande: instalarla como app en el iPhone (gratis)

La app es una página web estática: estos archivos (index.html, styles.css, sw.js, manifest.webmanifest, js/ e icons/).
Para que funcione al 100% (clima automático, IA para etiquetar, modo sin conexión e ícono en el inicio) tiene que estar en una dirección https propia. GitHub Pages es gratis:

1. Entrá a github.com y creá un repositorio **público** nuevo (por ejemplo `placard`).
2. En el repo: **Add file → Upload files** y arrastrá TODO el contenido de esta carpeta (incluidas las carpetas `js` e `icons`). Commit.
3. **Settings → Pages → Branch: main / (root) → Save**. En 1–2 minutos queda en `https://TU-USUARIO.github.io/placard/`.
4. En el iPhone de ella: abrir ese link en **Safari → Compartir → Agregar a pantalla de inicio**.
5. Usarla siempre desde el ícono (Safari y la app instalada guardan datos por separado).

Los datos (prendas, fotos, calendario) quedan solo en el teléfono. Desde Ajustes → Exportar backup se puede guardar una copia en Archivos/iCloud.
El repo público solo tiene el código, ninguna foto ni dato personal.
