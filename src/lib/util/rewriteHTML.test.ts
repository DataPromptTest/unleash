import fs from 'node:fs';
import path from 'node:path';
import { rewriteHTML } from './rewriteHTML.js';
import { fileURLToPath } from 'node:url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const input = fs
    .readFileSync(path.join(__dirname, '../../test/examples', 'index.html'))
    .toString();

test('rewriteHTML substitutes meta tag with existing rewrite value', () => {
    const result = rewriteHTML(input, '/hosted');
    expect(
        result.includes('<meta name="baseUriPath" content="/hosted" />'),
    ).toBe(true);
});

test('rewriteHTML substitutes meta tag with empty value', () => {
    const result = rewriteHTML(input, '');
    expect(result.includes('<meta name="baseUriPath" content="" />')).toBe(
        true,
    );
});

test('rewriteHTML substitutes asset paths correctly with baseUriPath', () => {
    const result = rewriteHTML(input, '/hosted');
    expect(
        result.includes(
            '<script type="module" crossorigin src="/hosted/static/index',
        ),
    ).toBe(true);
});

test('rewriteHTML substitutes asset paths correctly without baseUriPath', () => {
    const result = rewriteHTML(input, '');
    expect(
        result.includes('<script type="module" crossorigin src="/static/index'),
    ).toBe(true);
});

test('rewriteHTML substitutes asset paths correctly with cdnPrefix', () => {
    const result = rewriteHTML(input, '', 'https://cdn.getunleash.io/v4.1.0');
    expect(
        result.includes(
            '<script type="module" crossorigin src="https://cdn.getunleash.io/v4.1.0/static/index',
        ),
    ).toBe(true);
});

test('rewriteHTML swaps out faviconPath if cdnPrefix is set', () => {
    const result = rewriteHTML(input, '', 'https://cdn.getunleash.io/v4.1.0');
    expect(
        result.includes(
            '<link rel="icon" href="https://cdn.getunleash.io/v4.1.0/favicon.ico" />',
        ),
    ).toBe(true);
});

test('rewriteHTML sets favicon path to root', () => {
    const result = rewriteHTML(input, '');
    expect(result.includes('<link rel="icon" href="/favicon.ico" />')).toBe(
        true,
    );
});

describe('rewriteHTML font links', () => {
    const fontInput = [
        '<head>',
        '    ::fontLinks::',
        '    <script type="module" src="/static/index.js"></script>',
        '</head>',
    ].join('\n');

    const googleLinks = [
        '<link rel="preconnect" href="https://fonts.googleapis.com" />',
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
        'href="https://fonts.googleapis.com/css2?family=Sen:wght@400;500;600;700;800&display=swap"',
        'href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0"',
    ];

    test('uses Google Fonts links by default', () => {
        const result = rewriteHTML(fontInput, '');
        for (const link of googleLinks) {
            expect(result).toContain(link);
        }
        expect(result).not.toContain('/fonts/');
        expect(result).not.toContain('::fontLinks::');
    });

    test('uses Google Fonts links when selfHostedFonts is false', () => {
        const result = rewriteHTML(
            fontInput,
            '/unleash',
            undefined,
            undefined,
            undefined,
            false,
        );
        for (const link of googleLinks) {
            expect(result).toContain(link);
        }
        expect(result).not.toContain('/unleash/fonts/');
    });

    test('keeps Google Fonts links with cdnPrefix when selfHostedFonts is off', () => {
        const result = rewriteHTML(
            fontInput,
            '',
            'https://cdn.getunleash.io/v4.1.0',
        );
        for (const link of googleLinks) {
            expect(result).toContain(link);
        }
        expect(result).not.toContain('/fonts/');
        expect(result).not.toContain('::fontLinks::');
    });

    test('uses self-hosted links only when selfHostedFonts is on', () => {
        const result = rewriteHTML(
            fontInput,
            '',
            undefined,
            undefined,
            undefined,
            true,
        );
        expect(result).toContain(
            '<link rel="stylesheet" href="/fonts/sen/v1/sen.css" />',
        );
        expect(result).toContain(
            '<link rel="stylesheet" href="/fonts/material-symbols-outlined/v1/material-symbols-outlined.css" />',
        );
        expect(result).not.toContain('googleapis');
        expect(result).not.toContain('gstatic');
        expect(result).not.toContain('preconnect');
        expect(result).not.toContain('::fontLinks::');
    });

    test('applies baseUriPath to self-hosted links', () => {
        const result = rewriteHTML(
            fontInput,
            '/unleash',
            undefined,
            undefined,
            undefined,
            true,
        );
        expect(result).toContain(
            '<link rel="stylesheet" href="/unleash/fonts/sen/v1/sen.css" />',
        );
        expect(result).toContain(
            '<link rel="stylesheet" href="/unleash/fonts/material-symbols-outlined/v1/material-symbols-outlined.css" />',
        );
        expect(result).not.toContain('googleapis');
        expect(result).not.toContain('gstatic');
        expect(result).toContain('/unleash/static/index.js');
    });

    test('self-hosted links use baseUriPath, not cdnPrefix', () => {
        const result = rewriteHTML(
            fontInput,
            '/unleash',
            'https://cdn.getunleash.io/v4.1.0',
            undefined,
            undefined,
            true,
        );
        expect(result).toContain('href="/unleash/fonts/sen/v1/sen.css"');
        expect(result).not.toContain('cdn.getunleash.io/v4.1.0/fonts');
    });
});
