# QR Studio — Premium QR Code Generator

A feature-rich, client-side QR code generator with custom branding, logo overlay, and multiple export formats. No server required — everything runs in your browser.

## Features

- **Custom Colors** — Full control over foreground and background colors
- **Logo Overlay** — Upload your logo (PNG, JPG, SVG) and center it on the QR code with adjustable size
- **Error Correction** — Choose L (7%), M (15%), Q (25%), or H (30%) — use H for best logo compatibility
- **Export Formats** — Download as PNG or SVG
- **Copy to Clipboard** — One-click copy for quick sharing
- **Adjustable Size** — From 200px to 800px
- **Dark Premium UI** — Glass-morphism design with gradient accents
- **Real-time Preview** — Updates as you type

## Usage

1. Open `index.html` in any modern browser
2. Enter your content (URL, text, phone, email, etc.)
3. Customize colors, size, and error correction level
4. Upload a logo (drag & drop or click to browse)
5. Click **Generate QR Code**
6. Download as PNG/SVG or copy to clipboard

## Logo Tips

- Use a square (1:1) image for best results
- Set error correction to **H (30%)** when adding a logo — this allows the QR code to remain scannable even with the center obscured
- Adjust logo size between 15-40% of the QR code
- The tool automatically clears QR modules behind the logo area

## Technical Details

Built with vanilla JavaScript and the [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) library by Kazuhiko Arase. QR rendering is done via the Canvas 2D API, with SVG export for vector quality.

## License

MIT
