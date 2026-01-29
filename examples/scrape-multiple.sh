#!/bin/bash
# Scrape multiple news sites and save to JSON files

SITES=(
  "https://nos.nl"
  "https://nu.nl"
  "https://bbc.com/news"
  "https://news.bg"
)

OUTPUT_DIR="./output"
mkdir -p "$OUTPUT_DIR"

for url in "${SITES[@]}"; do
  # Extract domain name for filename
  domain=$(echo "$url" | sed -E 's|https?://([^/]+).*|\1|' | tr '.' '-')
  timestamp=$(date +%Y%m%d-%H%M%S)
  filename="${OUTPUT_DIR}/${domain}_${timestamp}.json"
  
  echo "Scraping $url..."
  node ../scrape.mjs "$url" --json > "$filename"
  
  if [ $? -eq 0 ]; then
    echo "  ✓ Saved to $filename"
  else
    echo "  ✗ Failed"
  fi
done

echo "Done! Output saved to $OUTPUT_DIR/"
