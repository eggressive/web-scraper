# 🕷️ Universal Web Scraper

A powerful, Puppeteer-based web scraper that handles JavaScript-heavy websites, GDPR consent walls, and dynamic content.

## Features

- ✅ **JavaScript Rendering** - Handles SPAs and dynamic content
- ✅ **Consent Wall Bypass** - Automatically bypasses GDPR/cookie consent popups
- ✅ **Multi-language Support** - Works with sites in any language
- ✅ **Flexible Output** - Text, JSON, HTML, or screenshots
- ✅ **Cross-platform** - Works on Linux, macOS, and Windows

## Installation

### Prerequisites

- Node.js 18+ 
- Chrome/Chromium (or let Puppeteer download it)

### Quick Start

```bash
# Clone the repository
git clone https://github.com/eggressive/web-scraper.git
cd web-scraper

# Install dependencies
npm install

# Make executable (Linux/macOS)
chmod +x scrape.mjs

# Run it
./scrape.mjs https://example.com
```

### Global Installation

```bash
npm install -g .
scrape https://example.com
```

## Usage

```bash
./scrape.mjs <url> [options]
```

### Options

| Option | Description |
|--------|-------------|
| `--json` | Output as JSON |
| `--full` | Include full page text (not just headlines) |
| `--screenshot <path>` | Save a screenshot |
| `--wait <ms>` | Extra wait time for dynamic content (default: 2000) |
| `--timeout <ms>` | Page load timeout (default: 30000) |
| `--html` | Output raw HTML |
| `--help`, `-h` | Show help |

### Examples

```bash
# Basic scrape - get headlines
./scrape.mjs https://bbc.com

# JSON output for processing
./scrape.mjs https://nos.nl --json

# Screenshot + scrape
./scrape.mjs https://nu.nl --screenshot homepage.png

# Full page content
./scrape.mjs https://example.com --full

# Slow sites - increase wait time
./scrape.mjs https://slow-site.com --wait 5000 --timeout 60000

# Pipe JSON to jq
./scrape.mjs https://news.bg --json | jq '.headlines[].text'
```

## Output Format

### Text Output (default)

```
🔍 Fetching: https://nos.nl/

📰 NOS.nl - Nieuws, Sport en Evenementen
════════════════════════════════════════

1. Breaking news headline
   🔗 https://nos.nl/artikel/12345

2. Another headline
   🔗 https://nos.nl/artikel/12346

⏱️  Fetched: 2024-01-29T22:00:00.000Z
```

### JSON Output (`--json`)

```json
{
  "title": "NOS.nl - Nieuws, Sport en Evenementen",
  "url": "https://www.nos.nl/",
  "timestamp": "2024-01-29T22:00:00.000Z",
  "headlines": [
    {
      "text": "Breaking news headline",
      "href": "https://nos.nl/artikel/12345"
    }
  ],
  "content": ""
}
```

## Tested Sites

| Site | Country | Status |
|------|---------|--------|
| [nos.nl](https://nos.nl) | 🇳🇱 Netherlands | ✅ Works |
| [nu.nl](https://nu.nl) | 🇳🇱 Netherlands | ✅ Works (bypasses DPG consent) |
| [news.bg](https://news.bg) | 🇧🇬 Bulgaria | ✅ Works |
| [bbc.com](https://bbc.com) | 🇬🇧 UK | ✅ Works |
| [cnn.com](https://cnn.com) | 🇺🇸 USA | ✅ Works |
| [spiegel.de](https://spiegel.de) | 🇩🇪 Germany | ✅ Works |

## Configuration

### Custom Chrome Path

Set the `CHROME_PATH` environment variable:

```bash
export CHROME_PATH=/path/to/chrome
./scrape.mjs https://example.com
```

### WSL (Windows Subsystem for Linux)

Install Chromium:

```bash
sudo apt update
sudo apt install chromium-browser
```

### Docker

```dockerfile
FROM node:20-slim

# Install Chromium
RUN apt-get update && apt-get install -y \
    chromium \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

ENV CHROME_PATH=/usr/bin/chromium

ENTRYPOINT ["node", "scrape.mjs"]
```

```bash
docker build -t scraper .
docker run scraper https://example.com
```

## Troubleshooting

### "No usable sandbox"

Add `--no-sandbox` flag (already included by default) or run:

```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

### Consent wall not bypassed

The scraper uses incognito mode to bypass most consent walls. If a site still shows consent:

1. Increase wait time: `--wait 5000`
2. The site may require manual consent handling

### Timeout errors

Increase timeout for slow sites:

```bash
./scrape.mjs https://slow-site.com --timeout 60000
```

### No headlines found

Some sites use non-standard HTML structures. Try:

```bash
./scrape.mjs https://example.com --html | grep -i "headline"
```

## API Usage

You can also import the scraper as a module:

```javascript
import { scrape } from './scraper.mjs';

const result = await scrape('https://example.com', {
  wait: 3000,
  full: true
});

console.log(result.headlines);
```

## Contributing

Pull requests welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Add tests if applicable
4. Submit a PR

## License

MIT License - see [LICENSE](LICENSE)

## Credits

Built with [Puppeteer](https://pptr.dev/) 🎭

---

Made with ❤️ by [eggressive](https://github.com/eggressive)
