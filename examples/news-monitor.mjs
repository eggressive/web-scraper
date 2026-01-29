#!/usr/bin/env node
/**
 * News Monitor Example
 * 
 * Periodically scrapes news sites and logs new headlines.
 * Usage: node news-monitor.mjs
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const scraperPath = join(__dirname, '..', 'scrape.mjs');

const SITES = [
  { name: 'NOS', url: 'https://nos.nl' },
  { name: 'NU.nl', url: 'https://nu.nl' },
];

const INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const seenHeadlines = new Set();

async function scrape(url) {
  return new Promise((resolve, reject) => {
    const proc = spawn('node', [scraperPath, url, '--json'], {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    
    let stdout = '';
    let stderr = '';
    
    proc.stdout.on('data', (data) => { stdout += data; });
    proc.stderr.on('data', (data) => { stderr += data; });
    
    proc.on('close', (code) => {
      if (code === 0) {
        try {
          resolve(JSON.parse(stdout));
        } catch (e) {
          reject(new Error(`Failed to parse JSON: ${e.message}`));
        }
      } else {
        reject(new Error(`Scraper exited with code ${code}: ${stderr}`));
      }
    });
  });
}

async function checkSite(site) {
  console.log(`\n🔍 Checking ${site.name}...`);
  
  try {
    const result = await scrape(site.url);
    let newCount = 0;
    
    for (const headline of result.headlines) {
      const key = `${site.name}:${headline.text}`;
      if (!seenHeadlines.has(key)) {
        seenHeadlines.add(key);
        newCount++;
        console.log(`  📰 NEW: ${headline.text}`);
        if (headline.href) {
          console.log(`     🔗 ${headline.href}`);
        }
      }
    }
    
    if (newCount === 0) {
      console.log(`  (No new headlines)`);
    } else {
      console.log(`  ✓ ${newCount} new headline(s)`);
    }
  } catch (err) {
    console.error(`  ✗ Error: ${err.message}`);
  }
}

async function runCheck() {
  console.log(`\n${'═'.repeat(50)}`);
  console.log(`📡 News check at ${new Date().toLocaleString()}`);
  console.log('═'.repeat(50));
  
  for (const site of SITES) {
    await checkSite(site);
  }
}

// Initial run
console.log('🕷️ News Monitor Started');
console.log(`Monitoring: ${SITES.map(s => s.name).join(', ')}`);
console.log(`Interval: ${INTERVAL_MS / 1000}s`);

await runCheck();

// Schedule periodic checks
setInterval(runCheck, INTERVAL_MS);

console.log('\nPress Ctrl+C to stop');
