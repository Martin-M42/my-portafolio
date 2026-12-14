# CV descargable

Fuente editable del CV de una página enlazado desde el portfolio.
El perfil, el uso de IA y la experiencia en Gobierno se editan en
`src/page/profile.json`, compartido con el sitio. Regenerar el PDF tras cada cambio.
`photo.jpg` conserva la foto extraída del PDF original.

Requisitos: Python 3 y `reportlab`.

```powershell
python scripts/cv/generate.py
```

El script actualiza `public/CV_WalterGuevara.pdf`. Después de modificarlo,
revisar el texto y renderizar el PDF para comprobar que no haya recortes.
`npm run build` copia ese mismo PDF a la compilación del sitio.
