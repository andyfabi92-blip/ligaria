# LigarIA

PWA en Next.js (App Router) + Tailwind. Sube una captura de chat (o pega el último mensaje), elige un tono y recibe 3 respuestas con Gemini.

## Ejecutar en local

```bash
npm install
cp .env.example .env.local     # PowerShell: Copy-Item .env.example .env.local
# escribe tu GEMINI_API_KEY en .env.local
npm run dev                    # http://localhost:3002
```

## Desplegar en Vercel (plan Hobby)

1. Sube la carpeta `ligaria/` a un repositorio (o impórtala como "Root Directory").
2. En Settings → Environment Variables añade `GEMINI_API_KEY` (y opcionalmente `GEMINI_MODEL`).
3. Deploy.

## Notas

- `POST /api/generate` (`multipart/form-data`): `image` (opcional), `text` (opcional), `mode` (`gracioso`, `coquetear`, `provocativo`, `enamorado`, `salvada`). Requiere imagen o texto. Responde `{ "replies": [3 textos] }`.
- La imagen se convierte a base64 en memoria, se envía a Gemini y se descarta. No se guarda nada.
- Vercel Hobby limita el cuerpo de una función a 4.5 MB. El navegador reduce la captura a 1280 px (JPEG) antes de enviarla; el servidor rechaza lo que pese más de 4 MB.
- Si falta o es inválida la clave, la API responde 503/502 con el motivo.
- Instalable: `public/manifest.json` + íconos PNG generados en `/icons/192` y `/icons/512`.
- El endpoint es público: cualquiera que abra la web consume tu cuota gratuita de Gemini. Si la publicas, añade un límite por IP (por ejemplo con Upstash Ratelimit).
