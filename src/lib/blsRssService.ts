export interface BlsIndicatorRecord {
  id: string;
  name: string;
  rawText: string;
  valueNum: number | null;
  period: string;
  unit: string;
  isPreliminary: boolean;
  descriptionTitle?: string;
  seriesId?: string;
  newsReleaseUrl?: string;
  historicalDataUrl?: string;
  mappedCoreId?: string;
}

export interface BlsRssFeedData {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  creator: string;
  indicators: BlsIndicatorRecord[];
}

export const OFFICIAL_BLS_FEED_XML = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xml:base="https://www.bls.gov/feeds" xmlns:dc="http://purl.org/dc/elements/1.1/">
	<channel>
		<title>Major Economic Indicators Latest Numbers</title>
		<link>https://www.bls.gov/bls/</link>
		<description>Latest Numbers for Major Economic Indicators, U.S. Bureau of Labor Statistics</description>
		<language>en</language>
		<item>
			<title>Major Economic Indicators Latest Numbers</title>
			<link>https://www.bls.gov/bls/</link>
			<description><![CDATA[													<p>Consumer Price Index (CPI):								<br>
																					<strong><span title="All items, U.S. city average, all urban consumers, 1982-84=100, 1-month percent change, seasonally adjusted" class="data">+0.6%  in Sep 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/cpi.toc.htm">News Release</a><br>		
																										<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=CUSR0000SA0&amp;output_view=pct_1mth">Historical Data</a>
							</p>
																																			<p>Unemployment Rate:								<br>
																					<strong><span title="In percent, seasonally adjusted" class="data">4.1%  in Oct 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/empsit.toc.htm">News Release</a><br>		
																		<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=LNS14000000">Historical Data</a>
							</p>
																												<p>Payroll Employment:								<br>
																					<strong><span title="Number of jobs, 1-month net change, seasonally adjusted" class="data">+165,000(p)  in Oct 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/empsit.toc.htm">News Release</a><br>		
																										<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=CES0000000001&amp;output_view=net_1mth">Historical Data</a>
							</p>
																												<p>Average Hourly Earnings:								<br>
																					<strong><span title="For all employees, seasonally adjusted" class="data">+$0.14(p)  in Oct 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/empsit.toc.htm">News Release</a><br>		
																										<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=CES0500000003&amp;output_view=net_1mth">Historical Data</a>
							</p>
																																			<p>Producer Price Index - Final Demand:								<br>
																					<strong><span title="Final Demand, 1-month percent change, seasonally adjusted" class="data">+1.3%(p)  in Sep 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/ppi.toc.htm">News Release</a><br>		
																										<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=WPSFD4&amp;output_view=pct_1mth">Historical Data</a>
							</p>
																																			<p>Employment Cost Index (ECI):								<br>
																					<strong><span title="Compensation, all civilian workers, quarterly percent change, seasonally adjusted" class="data">+0.8%  in 3rd Qtr of 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/eci.toc.htm">News Release</a><br>		
																		<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=CIS1010000000000Q">Historical Data</a>
							</p>
																																			<p>Productivity:								<br>
																					<strong><span title="Output per hour, nonfarm business, percent change from previous quarter at annual rate, seasonally adjusted" class="data">+3.6%  in 3rd Qtr of 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/prod2.toc.htm">News Release</a><br>		
																		<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=PRS85006092">Historical Data</a>
							</p>
																																			<p>U.S. Import Price Index:								<br>
																					<strong><span title="All imports, 1-month percent change, not seasonally adjusted" class="data">+1.1%  in Sep 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/ximpim.toc.htm">News Release</a><br>		
																										<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=EIUIR&amp;output_view=pct_1mth">Historical Data</a>
							</p>
																												<p>U.S. Export Price Index:								<br>
																					<strong><span title="All exports, 1-month percent change, not seasonally adjusted" class="data">+2.2%  in Sep 2026</span></strong><br>													<a href="https://www.bls.gov/news.release/ximpim.toc.htm">News Release</a><br>		
																										<a href="https://data.bls.gov/pdq/SurveyOutputServlet?data_tool=latest_numbers&amp;series_id=EIUIQ&amp;output_view=pct_1mth">Historical Data</a>
							</p>
																									<p><strong>p</strong>- preliminary</p>				]]></description>
			<pubDate>Fri,  6 Nov 2026 08:31:35 -0500</pubDate>
			<dc:creator>U.S. Bureau of Labor Statistics</dc:creator>
		</item>
	</channel>
</rss>`;

/**
 * Parses the BLS RSS XML string into structured typed indicator objects
 */
export function parseBlsRssFeedXml(xmlString: string): BlsRssFeedData {
  const result: BlsRssFeedData = {
    title: 'Major Economic Indicators Latest Numbers',
    link: 'https://www.bls.gov/bls/',
    description: 'Latest Numbers for Major Economic Indicators, U.S. Bureau of Labor Statistics',
    pubDate: 'Fri, 6 Nov 2026 08:31:35 -0500',
    creator: 'U.S. Bureau of Labor Statistics',
    indicators: []
  };

  try {
    // Extract pubDate
    const pubMatch = xmlString.match(/<pubDate>([^<]+)<\/pubDate>/i);
    if (pubMatch) {
      result.pubDate = pubMatch[1].trim();
    }

    // Extract title
    const titleMatch = xmlString.match(/<channel>\s*<title>([^<]+)<\/title>/i);
    if (titleMatch) {
      result.title = titleMatch[1].trim();
    }

    // Extract CDATA block
    const cdataMatch = xmlString.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
    const content = cdataMatch ? cdataMatch[1] : xmlString;

    // Split by <p> tags
    const pMatches = content.match(/<p>([\s\S]*?)<\/p>/gi) || [];

    for (const pBlock of pMatches) {
      // Skip the preliminary note footer
      if (/<strong>p<\/strong>- preliminary/i.test(pBlock)) continue;

      // Extract indicator label (before <br>)
      const labelMatch = pBlock.match(/<p>\s*([^:<]+):/i);
      if (!labelMatch) continue;
      const rawName = labelMatch[1].trim();

      // Extract data span
      const dataMatch = pBlock.match(/<span\s+title="([^"]*)"\s+class="data">([^<]+)<\/span>/i);
      const titleAttr = dataMatch ? dataMatch[1].trim() : '';
      const rawData = dataMatch ? dataMatch[2].trim() : '';

      // Extract news release URL
      const newsMatch = pBlock.match(/href="([^"]*news\.release[^"]*)"/i);
      const newsReleaseUrl = newsMatch ? newsMatch[1].replace(/&amp;/g, '&') : undefined;

      // Extract historical data URL and series ID
      const histMatch = pBlock.match(/href="([^"]*(?:SurveyOutputServlet|series_id|historical)[^"]*)"/i);
      const historicalDataUrl = histMatch ? histMatch[1].replace(/&amp;/g, '&') : undefined;
      const seriesMatch = historicalDataUrl ? historicalDataUrl.match(/series_id=([^"&]+)/i) : null;
      const seriesId = seriesMatch ? seriesMatch[1] : undefined;

      // Determine period and preliminary flag
      const isPreliminary = rawData.includes('(p)');
      const cleanData = rawData.replace(/\(p\)/g, '').trim();

      // Separate value and period: e.g. "+0.6% in Sep 2026", "4.1% in Oct 2026", "+165,000 in Oct 2026"
      const inIdx = cleanData.indexOf(' in ');
      let valuePart = cleanData;
      let periodPart = '';
      if (inIdx > -1) {
        valuePart = cleanData.substring(0, inIdx).trim();
        periodPart = cleanData.substring(inIdx + 4).trim();
      }

      // Determine unit and numeric value
      let unit = '%';
      let valueNum: number | null = null;
      let mappedCoreId = '';

      if (rawName.includes('CPI')) {
        unit = '%';
        mappedCoreId = 'cpi_headline';
        const num = parseFloat(valuePart.replace(/[%+]/g, ''));
        valueNum = !isNaN(num) ? num : null;
      } else if (rawName.includes('Unemployment')) {
        unit = '%';
        mappedCoreId = 'unemployment_rate';
        const num = parseFloat(valuePart.replace(/[%+]/g, ''));
        valueNum = !isNaN(num) ? num : null;
      } else if (rawName.includes('Payroll')) {
        unit = 'k';
        mappedCoreId = 'nfp';
        // e.g. "+165,000" -> 165
        const cleanJobs = valuePart.replace(/[,+]/g, '');
        const num = parseFloat(cleanJobs);
        valueNum = !isNaN(num) ? Math.round(num / 1000) : null;
      } else if (rawName.includes('Hourly Earnings')) {
        unit = '$';
        mappedCoreId = 'average_hourly_earnings';
        const num = parseFloat(valuePart.replace(/[+$]/g, ''));
        valueNum = !isNaN(num) ? num : null;
      } else if (rawName.includes('Producer Price')) {
        unit = '%';
        mappedCoreId = 'ppi_final_demand';
        const num = parseFloat(valuePart.replace(/[%+]/g, ''));
        valueNum = !isNaN(num) ? num : null;
      } else if (rawName.includes('Employment Cost')) {
        unit = '%';
        mappedCoreId = 'eci';
        const num = parseFloat(valuePart.replace(/[%+]/g, ''));
        valueNum = !isNaN(num) ? num : null;
      } else if (rawName.includes('Productivity')) {
        unit = '%';
        mappedCoreId = 'productivity';
        const num = parseFloat(valuePart.replace(/[%+]/g, ''));
        valueNum = !isNaN(num) ? num : null;
      } else if (rawName.includes('Import Price')) {
        unit = '%';
        mappedCoreId = 'import_prices';
        const num = parseFloat(valuePart.replace(/[%+]/g, ''));
        valueNum = !isNaN(num) ? num : null;
      } else if (rawName.includes('Export Price')) {
        unit = '%';
        mappedCoreId = 'export_prices';
        const num = parseFloat(valuePart.replace(/[%+]/g, ''));
        valueNum = !isNaN(num) ? num : null;
      }

      result.indicators.push({
        id: seriesId || rawName.toLowerCase().replace(/[^a-z0-9]/g, '_'),
        name: rawName,
        rawText: rawData,
        valueNum,
        period: periodPart,
        unit,
        isPreliminary,
        descriptionTitle: titleAttr,
        seriesId,
        newsReleaseUrl,
        historicalDataUrl,
        mappedCoreId
      });
    }
  } catch (err) {
    console.warn('[BLS RSS Parser] Failed to parse feed:', err);
  }

  return result;
}

const STORAGE_KEY = 'trademind_bls_custom_feed_xml';

export function getSavedBlsFeedXml(): string {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim().length > 50) return saved;
  }
  return OFFICIAL_BLS_FEED_XML;
}

export function saveBlsFeedXml(xml: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, xml);
  }
}

export function resetBlsFeedXml(): string {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
  return OFFICIAL_BLS_FEED_XML;
}
