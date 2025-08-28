import fs from 'fs';
import axios from 'axios';
import * as cheerio from 'cheerio';

async function dummyFetchUrl() {
    return fs.readFileSync('sample-die-Frau.html', 'utf-8');
}

async function fetchUrl(url) {
  try {
    const response = await axios.get(url);
    return response.data;
  } catch (error) {
    throw error;
  }
}

function cheerioLoad(html) {
    const $ = cheerio.load(html);
    return $;
}

// debug
function logCodePoints(str) {
  for (const char of str) {
    console.log(
      `'${char}' -> U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`
    );
  }
}
  
function cleanEntryText(text) {
    let clean = text;
    clean = clean.replace(/[\s\u00A0]+-[\s\u00A0]*$/gm, ''); // u00A0 is a non-breaking space
    clean = clean.trim();

    return clean;
}

async function main() {
    // const html = await fetchUrl('https://dict.leo.org/german-english/die Frau?partial=hide');
    // fs.writeFileSync('sample-die-Frau.html', html, 'utf-8');
    const html = await dummyFetchUrl();
    
    const $ = cheerioLoad(html);
    const $tables = $('[aria-label="Search results"] [id^="section-"]');
    
    // Cycle through each table
    for (let i =0; i < $tables.length; i++) {
        if (i > 0) break;
        const $table = $tables.eq(i);
        const title = $table.find('thead').text();
        const $rows = $table.find('tbody > tr');
        
        const dictEntries = {};

        // Cycle through each item in the table
        for (let j =0; j < $rows.length; j++) {
            const $row = $rows.eq(j);
            const $de = $row.find('[lang="de"]');
            const $en = $row.find('[lang="en"]');

            const plural = $de.text()
              ?.split(/\s+-/) // split on double whitespace + hyphen
              ?.slice(0, 1)[0] // only keep first
              ?.match(/pl.:\s?(.+)/)?.[1]; // look for 'pl'
            // console.log($de.text)());

            // remove ancillary text
            // $de.find('small').text('');
            $row.find('small').text('');

            // further reduce
            let de = cleanEntryText($de.text());
            let en = cleanEntryText($en.text());
            if (plural) de += ` (pl: ${plural})`;

            // construct & add to payload
            dictEntries[de] = dictEntries[de] || {};
            dictEntries[de].idx = dictEntries[de].idx || j;
            // PLACEHOLDER for data such as plural forms - dictEntries[de].plural
            dictEntries[de].en = dictEntries[de].en || [];
            dictEntries[de].en.push(en);
        }

        console.log('\n');
        console.log('──────────────────────────────\n', title, '\n──────────────────────────────')
        const sortedDictEntries = Object.entries(dictEntries).sort(
          ([entryA, dataA], [entryB, dataB]) => (dataA.idx - dataB.idx) // the map may have destroyed order. reconsrtuct
        );
        sortedDictEntries.slice(0, 2).forEach(([entry, data]) => {
          console.log(entry, data.idx);
          data.en.forEach(item => {
            console.log('   → ', item)
          })
        })

    }
}

main();
