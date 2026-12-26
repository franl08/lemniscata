import { DOMParser } from '@xmldom/xmldom';

export const parseXml = (source) =>
  new DOMParser({ onError: (level, message) => { throw new Error(`XML inválido: ${message}`); } })
    .parseFromString(source, 'application/xml').documentElement;
