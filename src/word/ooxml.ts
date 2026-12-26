/** Embrulha o OMML no pacote "Flat OPC" que o insertOoxml do Word aceita. */

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const M = 'http://schemas.openxmlformats.org/officeDocument/2006/math';

export interface PackageOptions {
  /** Equação em destaque (numa linha própria, centrada). */
  display: boolean;
  /** Espaço a seguir à equação, para que o Word não a transforme em destaque numa linha vazia. */
  trailingSpace?: boolean;
}

export function paragraphXml(omml: string, { display, trailingSpace }: PackageOptions): string {
  if (display) {
    return `<w:p><m:oMathPara><m:oMathParaPr><m:jc m:val="centerGroup"/></m:oMathParaPr>${omml}</m:oMathPara></w:p>`;
  }
  const space = trailingSpace ? '<w:r><w:t xml:space="preserve"> </w:t></w:r>' : '';
  return `<w:p>${omml}${space}</w:p>`;
}

export function buildPackage(omml: string, options: PackageOptions): string {
  return `<pkg:package xmlns:pkg="http://schemas.microsoft.com/office/2006/xmlPackage">
<pkg:part pkg:name="/_rels/.rels" pkg:contentType="application/vnd.openxmlformats-package.relationships+xml">
<pkg:xmlData><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships></pkg:xmlData>
</pkg:part>
<pkg:part pkg:name="/word/document.xml" pkg:contentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml">
<pkg:xmlData><w:document xmlns:w="${W}" xmlns:m="${M}"><w:body>${paragraphXml(omml, options)}</w:body></w:document></pkg:xmlData>
</pkg:part>
</pkg:package>`;
}
