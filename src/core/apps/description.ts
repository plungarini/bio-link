/** One block of an app description: an optional short heading over its paragraphs. */
export interface DescriptionSection {
	heading?: string;
	paragraphs: string[];
}

const MARK = '»';
/** A longer » line is a sentence that happens to open with the mark, not a heading. */
const HEADING_MAX = 60;

/**
 * Reads the Even Hub store text: blocks split by blank lines, a block opening with a short "» Heading"
 * line over its body. Text without the marks reads as plain paragraphs.
 */
export function parseDescription(text: string): DescriptionSection[] {
	const sections: DescriptionSection[] = [];
	for (const block of text.replace(/\r\n?/g, '\n').split(/\n{2,}/)) {
		const lines = block
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean);
		const [first, ...rest] = lines;
		if (!first) continue;
		if (!first.startsWith(MARK)) {
			pushParagraphs(sections, lines);
			continue;
		}
		const label = first.slice(MARK.length).trim();
		if (rest.length > 0 && label.length <= HEADING_MAX) sections.push({ heading: label, paragraphs: rest });
		else pushParagraphs(sections, [label, ...rest]);
	}
	return sections;
}

/** Paragraphs with no heading join the section before them when it has none either. */
function pushParagraphs(sections: DescriptionSection[], paragraphs: string[]): void {
	const last = sections.at(-1);
	if (last && !last.heading) last.paragraphs.push(...paragraphs);
	else sections.push({ paragraphs });
}

/** The first paragraph of the store text, for short descriptions; undefined when the text has none. */
export function leadParagraph(text: string): string | undefined {
	return parseDescription(text)[0]?.paragraphs[0];
}

/** One line of sentences, for structured data and the llms files. */
export function plainDescription(text: string): string {
	return parseDescription(text)
		.flatMap(({ heading, paragraphs }) => [...(heading ? [sentence(heading)] : []), ...paragraphs])
		.join(' ');
}

const sentence = (text: string): string => (/[.!?:]$/.test(text) ? text : `${text}.`);
