const HTML_ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&lt;': '<',
  '&gt;': '>',
  '&nbsp;': ' ',
  '&ndash;': '–',
  '&mdash;': '—',
  '&lsquo;': '‘',
  '&rsquo;': '’',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&laquo;': '«',
  '&raquo;': '»',
  '&hellip;': '...',
  '&bull;': '•',
  '&middot;': '·',
  '&ordm;': 'º',
  '&ordf;': 'ª',
  '&deg;': '°',
  '&sup2;': '²',
  '&sup3;': '³',
  '&times;': '×',
  '&reg;': '®',
  '&trade;': '™',
  '&copy;': '©',
  '&Aacute;': 'Á',
  '&aacute;': 'á',
  '&Agrave;': 'À',
  '&agrave;': 'à',
  '&Acirc;': 'Â',
  '&acirc;': 'â',
  '&Atilde;': 'Ã',
  '&atilde;': 'ã',
  '&Auml;': 'Ä',
  '&auml;': 'ä',
  '&Ccedil;': 'Ç',
  '&ccedil;': 'ç',
  '&Eacute;': 'É',
  '&eacute;': 'é',
  '&Egrave;': 'È',
  '&egrave;': 'è',
  '&Ecirc;': 'Ê',
  '&ecirc;': 'ê',
  '&Iacute;': 'Í',
  '&iacute;': 'í',
  '&Igrave;': 'Ì',
  '&igrave;': 'ì',
  '&Icirc;': 'Î',
  '&icirc;': 'î',
  '&Ntilde;': 'Ñ',
  '&ntilde;': 'ñ',
  '&Oacute;': 'Ó',
  '&oacute;': 'ó',
  '&Ograve;': 'Ò',
  '&ograve;': 'ò',
  '&Ocirc;': 'Ô',
  '&ocirc;': 'ô',
  '&Otilde;': 'Õ',
  '&otilde;': 'õ',
  '&Ouml;': 'Ö',
  '&ouml;': 'ö',
  '&Uacute;': 'Ú',
  '&uacute;': 'ú',
  '&Ugrave;': 'Ù',
  '&ugrave;': 'ù',
  '&Ucirc;': 'Û',
  '&ucirc;': 'û',
  '&Uuml;': 'Ü',
  '&uuml;': 'ü',
};

const UTF8_AS_LATIN1_REPLACEMENTS: Array<[RegExp, string]> = [
  [/Ã¡/g, 'á'],
  [/Ã /g, 'à'],
  [/Ã¢/g, 'â'],
  [/Ã£/g, 'ã'],
  [/Ã¤/g, 'ä'],
  [/Ã§/g, 'ç'],
  [/Ã©/g, 'é'],
  [/Ã¨/g, 'è'],
  [/Ãª/g, 'ê'],
  [/Ã­/g, 'í'],
  [/Ã³/g, 'ó'],
  [/Ã´/g, 'ô'],
  [/Ãµ/g, 'õ'],
  [/Ãº/g, 'ú'],
  [/Ã¼/g, 'ü'],
  [/Ã/g, 'Á'],
  [/Ã€/g, 'À'],
  [/Ã‚/g, 'Â'],
  [/Ãƒ/g, 'Ã'],
  [/Ã‡/g, 'Ç'],
  [/Ã‰/g, 'É'],
  [/ÃŠ/g, 'Ê'],
  [/Ã/g, 'Í'],
  [/Ã“/g, 'Ó'],
  [/Ã”/g, 'Ô'],
  [/Ã•/g, 'Õ'],
  [/Ãš/g, 'Ú'],
  [/Âº/g, 'º'],
  [/Âª/g, 'ª'],
  [/Â°/g, '°'],
  [/Â²/g, '²'],
  [/Â /g, ' '],
  [/â€“/g, '–'],
  [/â€”/g, '—'],
  [/â€œ/g, '“'],
  [/â€/g, '”'],
  [/â€™/g, '’'],
  [/â€˜/g, '‘'],
  [/â€¢/g, '•'],
  [/â€¦/g, '...'],
];

const FFFD_WORD_REPAIRS: Array<[RegExp, string]> = [
  [/\bA\uFFFDo\b/g, 'Aço'],
  [/\ba\uFFFDo\b/g, 'aço'],
  [/\bA\uFFFDos\b/g, 'Aços'],
  [/\ba\uFFFDos\b/g, 'aços'],
  [/\bAcess\uFFFDrio(s?)\b/g, 'Acessório$1'],
  [/\bacess\uFFFDrio(s?)\b/g, 'acessório$1'],
  [/\bDiferen\uFFFDa(s?)\b/g, 'Diferença$1'],
  [/\bdiferen\uFFFDa(s?)\b/g, 'diferença$1'],
  [/\bVoc\uFFFD(s?)\b/g, 'Você$1'],
  [/\bvoc\uFFFD(s?)\b/g, 'você$1'],
  [/\bN\uFFFDo\b/g, 'Não'],
  [/\bn\uFFFDo\b/g, 'não'],
  [/\bPe\uFFFDa(s?)\b/g, 'Peça$1'],
  [/\bpe\uFFFDa(s?)\b/g, 'peça$1'],
  [/\bS\uFFFDo\b/g, 'São'],
  [/\bs\uFFFDo\b/g, 'são'],
  [/\bCont\uFFFDm\b/g, 'Contém'],
  [/\bcont\uFFFDm\b/g, 'contém'],
  [/\bAlian\uFFFDa(s?)\b/g, 'Aliança$1'],
  [/\balian\uFFFDa(s?)\b/g, 'aliança$1'],
  [/\bPresen\uFFFDa\b/g, 'Presença'],
  [/\bpresen\uFFFDa\b/g, 'presença'],
  [/\bJun\uFFFD\uFFFDo\b/g, 'Junção'],
  [/\bjun\uFFFD\uFFFDo\b/g, 'junção'],
  [/\bSolit\uFFFDrio(s?)\b/g, 'Solitário$1'],
  [/\bsolit\uFFFDrio(s?)\b/g, 'solitário$1'],
  [/\bZirc\uFFFDnia(s?)\b/g, 'Zircônia$1'],
  [/\bzirc\uFFFDnia(s?)\b/g, 'zircônia$1'],
  [/\bCord\uFFFDo\b/g, 'Cordão'],
  [/\bcord\uFFFDo\b/g, 'cordão'],
  [/\bCord\uFFFDes\b/g, 'Cordões'],
  [/\bcord\uFFFDes\b/g, 'cordões'],
  [/\bAn\uFFFDis\b/g, 'Anéis'],
  [/\ban\uFFFDis\b/g, 'anéis'],
  [/\bCir\uFFFDrgic([oa]s?)\b/g, 'Cirúrgic$1'],
  [/\bcir\uFFFDrgic([oa]s?)\b/g, 'cirúrgic$1'],
  [/\bInoxid\uFFFDve(l|is)\b/g, 'Inoxidáve$1'],
  [/\binoxid\uFFFDve(l|is)\b/g, 'inoxidáve$1'],
  [/\bHipoalerg\uFFFDnic([oa]s?)\b/g, 'Hipoalergênic$1'],
  [/\bhipoalerg\uFFFDnic([oa]s?)\b/g, 'hipoalergênic$1'],
  [/\bOxida\uFFFD\uFFFDo\b/g, 'Oxidação'],
  [/\boxida\uFFFD\uFFFDo\b/g, 'oxidação'],
  [/\bCole\uFFFD\uFFFDo\b/g, 'Coleção'],
  [/\bcole\uFFFD\uFFFDo\b/g, 'coleção'],
  [/\bOcasi\uFFFDo\b/g, 'Ocasião'],
  [/\bocasi\uFFFDo\b/g, 'ocasião'],
  [/\bOcasi\uFFFDes\b/g, 'Ocasiões'],
  [/\bocasi\uFFFDes\b/g, 'ocasiões'],
  [/\bDurabilidade\b/g, 'Durabilidade'],
  [/\bPr\uFFFDtic([oa]s?)\b/g, 'Prátic$1'],
  [/\bpr\uFFFDtic([oa]s?)\b/g, 'prátic$1'],
  [/\bCl\uFFFDssic([oa]s?)\b/g, 'Clássic$1'],
  [/\bcl\uFFFDssic([oa]s?)\b/g, 'clássic$1'],
  [/\bTamb\uFFFDm\b/g, 'Também'],
  [/\btamb\uFFFDm\b/g, 'também'],
  [/\bAl\uFFFDm\b/g, 'Além'],
  [/\bal\uFFFDm\b/g, 'além'],
  [/\bAt\uFFFD\b/g, 'Até'],
  [/\bat\uFFFD\b/g, 'até'],
  [/\bEst\uFFFD\b/g, 'Está'],
  [/\best\uFFFD\b/g, 'está'],
  [/\b\uFFFDgua\b/gi, 'água'],
  [/\bReferente\s+\uFFFD:/gi, 'Referente à:'],
  [/\bREFERENTE\s+\uFFFD:/g, 'REFERENTE À:'],
  [/\bum\s+s\uFFFD\b/gi, 'um só'],
  [/,\s*\uFFFD\s+na\b/gi, ', é na'],
];

const PT_TITLE_ACCENT_FIXES: Array<[RegExp, string]> = [
  [/\bAco\b/g, 'Aço'],
  [/\baco\b/g, 'aço'],
  [/\bAo\s+(?=Inox|Banhado|Cir[uú]rgico|316L)/gi, 'Aço '],
  [/\bInoxidavel\b/g, 'Inoxidável'],
  [/\binoxidavel\b/g, 'inoxidável'],
  [/\bCirurgico\b/g, 'Cirúrgico'],
  [/\bcirurgico\b/g, 'cirúrgico'],
  [/\bSolitario\b/g, 'Solitário'],
  [/\bsolitario\b/g, 'solitário'],
  [/\bZirconia\b/g, 'Zircônia'],
  [/\bzirconia\b/g, 'zircônia'],
  [/\bAlianca\b/g, 'Aliança'],
  [/\balianca\b/g, 'aliança'],
  [/\bAliancas\b/g, 'Alianças'],
  [/\baliancas\b/g, 'alianças'],
  [/\bCordao\b/g, 'Cordão'],
  [/\bcordao\b/g, 'cordão'],
  [/\bCordoes\b/g, 'Cordões'],
  [/\bcordoes\b/g, 'cordões'],
  [/\bAneis\b/g, 'Anéis'],
  [/\baneis\b/g, 'anéis'],
  [/\bOuro\s+18K\b/g, 'Ouro 18k'],
  [/\b18K\b/g, '18k'],
];

export function decodeHtmlEntities(text: string): string {
  if (!text) return '';
  return text
    .replace(/&[a-zA-Z0-9#]+;/g, (entity) => {
      if (HTML_ENTITY_MAP[entity] !== undefined) {
        return HTML_ENTITY_MAP[entity];
      }
      const hexMatch = entity.match(/^&#x([0-9a-fA-F]+);$/i);
      if (hexMatch?.[1]) {
        const cp = parseInt(hexMatch[1], 16);
        if (Number.isInteger(cp) && cp > 0 && cp <= 0x10ffff) {
          return String.fromCodePoint(cp);
        }
      }
      const decMatch = entity.match(/^&#(\d+);$/);
      if (decMatch?.[1]) {
        const cp = parseInt(decMatch[1], 10);
        if (Number.isInteger(cp) && cp > 0 && cp <= 0x10ffff) {
          return String.fromCodePoint(cp);
        }
      }
      return entity;
    });
}

export function repairCorruptedPortugueseText(raw: string): string {
  if (!raw) return '';
  let text = decodeHtmlEntities(raw)
    .replace(/\u0336/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ');

  for (const [pattern, replacement] of UTF8_AS_LATIN1_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }

  if (text.includes('\uFFFD')) {
    for (const [pattern, replacement] of FFFD_WORD_REPAIRS) {
      text = text.replace(pattern, replacement);
    }
    text = text.replace(/\uFFFD/g, '');
  }

  return text;
}

export function isRicKn9veReference(raw?: string | null): boolean {
  const lower = String(raw || '').toLowerCase();
  return (
    lower.includes('rik9shop') ||
    lower.includes('rik9') ||
    lower.includes('rik 9') ||
    lower.includes('rickn9ve') ||
    lower.includes('ricknove') ||
    lower.includes('rick9') ||
    lower.includes('rick 9') ||
    lower.includes('rick nove') ||
    lower.includes('sistemawbuy')
  );
}

export function normalizeSupplierName(raw?: string | null, supplierUrl?: string | null): string {
  if (isRicKn9veReference(supplierUrl) || isRicKn9veReference(raw)) {
    return 'RicKn9ve';
  }
  const cleaned = repairCorruptedPortugueseText(String(raw || ''))
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'Fornecedor Parceiro';
}

export function stripSupplierMentions(text: string, mode: 'title' | 'description'): string {
  let result = text;

  if (mode === 'description') {
    result = result
      .replace(
        /As\s+peças\s+comercializadas\s+(?:pela|por)\s+(?:RIK\s*9(?:\s*(?:JOIAS|SHOP))?|RicKn9ve|Rickn9ve|Rick\s*9|nossa\s+loja)\s*,?\s*são/gi,
        'As peças EVORAH são'
      )
      .replace(
        /comercializadas\s+(?:pela|por)\s+(?:RIK\s*9(?:\s*(?:JOIAS|SHOP))?|RicKn9ve|Rickn9ve|Rick\s*9|nossa\s+loja)/gi,
        'da curadoria EVORAH'
      )
      .replace(/\b(?:na|da)\s+nossa\s+loja\b/gi, 'na EVORAH');
  }

  result = result
    .replace(/https?:\/\/(?:www\.)?rik9shop\.com\.br[^\s]*/gi, '')
    .replace(/\brik9shop(?:\.com(?:\.br)?)?\b/gi, '')
    .replace(/Atacado,?\s*Varejo\s*ou\s*Drop(?:shipping)?(?:,?\s*[ée]\s*na\s*(?:RIK\s*9|RicKn9ve|Rick\s*9))?/gi, '')
    .replace(
      /\b(?:na|da|pela|do)\s+(?:RIK\s*9(?:\s*(?:JOIAS|SHOP))?|RicKn9ve|Rickn9ve|Rick\s*9|Rick\s*Nove|Rik9shop)\b/gi,
      ''
    )
    .replace(
      /\b(?:RIK\s*9\s*JOIAS|RIK\s*9\s*SHOP|RIK9SHOP|RIK\s*9|RIK9|RICKN9VE|RICKNOVE|RICK\s*9|RICK\s*NOVE)\b/gi,
      ''
    )
    .replace(/\|\s*Shopee\s*Brasil.*$/gi, '')
    .replace(/-\s*Shopee\s*Brasil.*$/gi, '')
    .replace(/\bShopee\s*Brasil\b/gi, '')
    .replace(/\bShopee\b/gi, '')
    .replace(/\|\s*TikTok\s*Shop.*$/gi, '')
    .replace(/-\s*TikTok\s*Shop.*$/gi, '')
    .replace(/\bTikTok\s*Shop\b/gi, '')
    .replace(/\|\s*Mercado\s*Livre.*$/gi, '')
    .replace(/\bMercado\s*Livre\b/gi, '')
    .replace(/\bAliExpress\b/gi, '');

  return result;
}

export function cleanWhiteLabelTitle(raw: string): string {
  let text = repairCorruptedPortugueseText(raw);

  if (text.includes('|')) {
    const parts = text
      .split('|')
      .map((p) => p.trim())
      .filter(Boolean);
    const meaningfulParts = parts.filter((part) => {
      const lower = part.toLowerCase();
      if (
        lower.includes('shopee') ||
        lower.includes('tiktok') ||
        lower.includes('mercado livre') ||
        lower.includes('aliexpress') ||
        isRicKn9veReference(lower) ||
        lower.includes('atacado, varejo')
      ) {
        return false;
      }
      if (/^[💰🔥⚡✨🛍️\s]*R\$\s*\d/i.test(part)) return false;
      if (/^-\d+%$/i.test(part)) return false;
      return true;
    });
    if (meaningfulParts.length > 0) {
      text = meaningfulParts.join(' - ');
    }
  }

  text = text
    .replace(/^(?:[💰🔥⚡✨🛍️💎👑🎁]+\s*)+/gu, '')
    .replace(/^R\$\s*\d+(?:[.,]\d{2})?\s*(?:-\d+%\s*)?/i, '')
    .replace(/^[💰🔥⚡✨🛍️💎👑🎁|\-\s]+/gu, '')
    .replace(/^Compre\s+na\s+\S+\s+agora!?\s*/gi, '')
    .replace(/^(?:Comprar|Compre(?:\s+agora|\s+online)?|Oferta|Promo[çc][ãa]o|Atacado|Varejo|Drop(?:shipping)?)\s+/i, '')
    .replace(/\s*(?:[-–|]\s*)?a\s+partir\s+de\s+R\$\s*[\d.,]+.*$/i, '')
    .replace(/\s*(?:[-–|]\s*)?por\s+(?:apenas\s+)?R\$\s*[\d.,]+.*$/i, '')
    .replace(/\s*(?:[-–|]\s*)?em\s+at[ée]\s+\d+x\s+de\s+R\$\s*[\d.,]+.*$/i, '');

  text = stripSupplierMentions(text, 'title');

  // Remove supplier reference/SKU codes (e.g. "C-52", "P-50", "A-26", "Ref: 123") without removing jewelry specs (3mm, 18k, 316L, 60cm)
  text = text
    .replace(/\s*(?:[-–|]\s*|\s+)(?:ref|c[oó]d|sku)\.?\s*:?\s*[a-z]{0,3}-?\d{1,6}\b/gi, '')
    .replace(/(?:\s*[-–|]\s*|\s+)[A-Z]{1,3}-\d{1,5}(?=\s*$|\s*[-–|])/g, '')
    .replace(/\s*[-–|]\s*\d{1,4}\s*$/g, '');

  for (const [pattern, replacement] of PT_TITLE_ACCENT_FIXES) {
    text = text.replace(pattern, replacement);
  }

  return text
    .replace(/\s*[-–|:,/]+\s*$/g, '')
    .replace(/^\s*[-–|:,/]+\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function buildEvorahFallbackDescription(productTitle: string): string {
  const cleanTitle = cleanWhiteLabelTitle(productTitle) || 'Joia EVORAH';
  return `${cleanTitle} com acabamento de alta joalheria EVORAH. Desenvolvida para uso diário com brilho duradouro, conforto anatômico e visual atemporal que eleva qualquer composição.`;
}

export function cleanWhiteLabelDescription(raw: string, productTitle: string): string {
  let desc = repairCorruptedPortugueseText(raw)
    .replace(/^Compre\s+.+?\s+na\s+Shopee\s+Brasil!\s*/i, '')
    .replace(/Pol[ií]tica\s+de\s+Devolu[çc][ãa]o\s+Shopee\s*:[\s\S]*$/i, '')
    .replace(/IMPORTANTE:\s*A cor pode ser ligeiramente diferente[\s\S]*$/i, '')
    .replace(/Compre\s+agora\s+sua[\s\S]*$/i, '')
    .replace(/VALOR\s+REFERENTE\s+[ÀA]\s*:?\s*\d+\s*UNIDADES?\s*/gi, '')
    .replace(/\u2E3B+/g, '\n')
    .replace(/\r\n/g, '\n');

  // Fix missing spaces after punctuation when HTML tags were stripped without separators
  desc = desc.replace(/([.!?])([A-ZÁÉÍÓÚÂÊÔÃÕÇ])/g, '$1 $2');

  desc = stripSupplierMentions(desc, 'description');

  // Fix remaining common accent misses in body copy
  desc = desc
    .replace(/\bem\s+ao\b/gi, 'em aço')
    .replace(/\be\s+ao\b/gi, 'e aço')
    .replace(/\s*,\s*,+/g, ',')
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // If description was truncated with "..." / "…", avoid showing half-cut words like "cont..." or "em um s..."
  if (/(?:\.\.\.|…)\s*$/.test(desc)) {
    const withoutEllipsis = desc.replace(/(?:\.\.\.|…)\s*$/, '').trim();
    const lastSentenceEnd = Math.max(
      withoutEllipsis.lastIndexOf('.'),
      withoutEllipsis.lastIndexOf('!'),
      withoutEllipsis.lastIndexOf('?')
    );
    if (lastSentenceEnd >= 55) {
      desc = `${withoutEllipsis.slice(0, lastSentenceEnd + 1).trim()} Acabamento premium com curadoria EVORAH para brilho duradouro no dia a dia.`;
    } else {
      desc = buildEvorahFallbackDescription(productTitle);
    }
  }

  const lower = desc.toLowerCase();
  if (
    !desc ||
    desc.length < 25 ||
    lower.includes('shopping on tiktok') ||
    lower.includes('ofertas incríveis') ||
    lower.includes('continuando para a loja') ||
    lower.includes('verificando navegador')
  ) {
    return buildEvorahFallbackDescription(productTitle);
  }

  return desc;
}

export function generateCleanProductSlug(name: string, suffix?: string): string {
  const cleanTitle = cleanWhiteLabelTitle(name) || 'joia-evorah';
  const base = cleanTitle
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 72)
    .replace(/-+$/, '');

  const tail = suffix || Date.now().toString().slice(-4);
  return `${base || 'joia-evorah'}-${tail}`;
}
