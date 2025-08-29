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

function prettyPrint(table, entries = 1) {
  const { title, data } = table || {};

  console.log('──────────────────────────────\n', title, '\n──────────────────────────────')
  // console.log(data)

  data.slice(0, entries).forEach(entry => {
    console.log(entry.de, entry.plural ? `(pl: ${entry.plural})` : '', entry.idx);
    console.log('   → ', entry.en.join(', '));
    console.log('')
  });
}

function parsePayload(html) {
  const tableEntries = [];
  const $ = cheerioLoad(html);
  const $tables = $('[aria-label="Search results"] [id^="section-"]');

  /* Yes it's nested loops. There are only ever ~5 tables. I could make highly
  specific selectors, but this tradeoff is better debugging */

  // Cycle through each table
  for (let i = 0; i < $tables.length; i++) {
    const dictEntries = {};
    const $table = $tables.eq(i);
    const title = $table.find('thead').text();
    const $rows = $table.find('tbody > tr');


    // Cycle through each item in the table
    for (let j = 0; j < $rows.length; j++) {
      const $row = $rows.eq(j);
      const $de = $row.find('[lang="de"]');
      const $en = $row.find('[lang="en"]');

      const plural = $de.text()
        ?.split(/\s+-/) // split on double whitespace + hyphen
        ?.slice(0, 1)[0] // only keep first
        ?.match(/pl.:\s?(.+)/)?.[1]; // look for 'pl'

      // remove ancillary text
      $row.find('small').text('');

      // further reduce
      const de = cleanEntryText($de.text());
      const en = cleanEntryText($en.text());

      // construct & add to payload
      dictEntries[de] = dictEntries[de] || {};
      dictEntries[de].idx = dictEntries[de].idx || j;
      dictEntries[de].plural = dictEntries[de].plural || plural;
      dictEntries[de].de = dictEntries[de].de || de;
      dictEntries[de].en = dictEntries[de].en || [];

      dictEntries[de].en.push(en);
    }

    // Reconstruct the order, since maps dont preserve order
    const tableData = Object.values(dictEntries).sort(
      (dataA, dataB) => (dataA.idx - dataB.idx)
    )

    tableEntries.push({
      title,
      data: tableData,
    });
  }

  return tableEntries;
}

async function main() {
  // const html = await fetchUrl('https://dict.leo.org/german-english/die Frau');
  // fs.writeFileSync('sample-die-Frau.html', html, 'utf-8');
  const html = await dummyFetchUrl();
  const results = parsePayload(html);
  // console.log(results);

  prettyPrint(results.slice(0, 1)[0], 2);

  // console.log('\n');
  // 

  
  
}

main();


