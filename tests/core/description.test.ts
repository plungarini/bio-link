import { describe, expect, it } from 'vitest';
import { parseDescription, plainDescription } from '../../src/core/apps';

const API_TEXT =
	'Intro line.\r\n\r\n» First head\r\nFirst body.\r\n\r\n» Second head\r\nSecond body one.\r\nSecond body two.';

describe('parseDescription', () => {
	it('splits an intro and the » sections, whatever the line endings', () => {
		expect(parseDescription(API_TEXT)).toEqual([
			{ paragraphs: ['Intro line.'] },
			{ heading: 'First head', paragraphs: ['First body.'] },
			{ heading: 'Second head', paragraphs: ['Second body one.', 'Second body two.'] },
		]);
	});

	it('reads a » line that is a whole sentence as a paragraph, not a heading', () => {
		const long = 'It turns your birth date into three hidden currents: physical, emotional, and intellectual.';
		expect(parseDescription(`» ${long}\n\n» Open it. Watch.`)).toEqual([
			{ paragraphs: [long, 'Open it. Watch.'] },
		]);
	});

	it('keeps plain text as paragraphs and has nothing for blank text', () => {
		expect(parseDescription('One.\n\nTwo.')).toEqual([{ paragraphs: ['One.', 'Two.'] }]);
		expect(parseDescription('  \n ')).toEqual([]);
	});
});

describe('plainDescription', () => {
	it('flattens the sections into one line of sentences', () => {
		expect(plainDescription(API_TEXT)).toBe(
			'Intro line. First head. First body. Second head. Second body one. Second body two.',
		);
	});
});
