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

const fontLinksInput = `<html>
    <head>
        <meta name="baseUriPath" content="::baseUriPath::" />
        ::fontLinks::
    </head>
</html>`;

test('rewriteHTML replaces fontLinks with Google Fonts links by default', () => {
    const result = rewriteHTML(fontLinksInput, '');
    expect(result).not.toContain('::fontLinks::');
    expect(result).toContain(
        '<link rel="preconnect" href="https://fonts.googleapis.com" />',
    );
    expect(result).toContain(
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    );
    expect(result).toContain(
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sen:wght@400;500;600;700;800&display=swap" />',
    );
    expect(result).toContain(
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0" />',
    );
    expect(result).not.toContain('/fonts/');
});

test('rewriteHTML keeps Google Fonts links when selfHostedFonts is false and a cdnPrefix is set', () => {
    const result = rewriteHTML(
        fontLinksInput,
        '',
        'https://cdn.getunleash.io/v4.1.0',
        undefined,
        undefined,
        false,
    );
    expect(result).not.toContain('::fontLinks::');
    expect(result).toContain('https://fonts.googleapis.com/css2?family=Sen');
    expect(result).toContain('https://fonts.gstatic.com');
});

test('rewriteHTML replaces fontLinks with self-hosted links when selfHostedFonts is true', () => {
    const result = rewriteHTML(
        fontLinksInput,
        '/unleash',
        undefined,
        undefined,
        undefined,
        true,
    );
    expect(result).not.toContain('::fontLinks::');
    expect(result).not.toContain('::baseUriPath::');
    expect(result).toContain(
        '<link rel="stylesheet" href="/unleash/fonts/sen/v1/sen.css" />',
    );
    expect(result).toContain(
        '<link rel="stylesheet" href="/unleash/fonts/material-symbols-outlined/v1/material-symbols-outlined.css" />',
    );
    expect(result).not.toContain('googleapis');
    expect(result).not.toContain('gstatic');
    expect(result).not.toContain('preconnect');
});

test('rewriteHTML self-hosted links work without baseUriPath', () => {
    const result = rewriteHTML(
        fontLinksInput,
        '',
        undefined,
        undefined,
        undefined,
        true,
    );
    expect(result).toContain('href="/fonts/sen/v1/sen.css"');
    expect(result).toContain(
        'href="/fonts/material-symbols-outlined/v1/material-symbols-outlined.css"',
    );
});

test('rewriteHTML sets favicon path to root', () => {
    const result = rewriteHTML(input, '');
    expect(result.includes('<link rel="icon" href="/favicon.ico" />')).toBe(
        true,
    );
});
