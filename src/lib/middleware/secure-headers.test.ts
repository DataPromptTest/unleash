import express from 'express';
import supertest from 'supertest';
import { createTestConfig } from '../../test/config/test-config.js';
import secureHeaders from './secure-headers.js';

const GOOGLE_FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

const getCsp = async (selfHostedFonts?: boolean) => {
    const config = createTestConfig({
        secureHeaders: true,
        server: selfHostedFonts === undefined ? undefined : { selfHostedFonts },
    });
    const app = express();
    app.use(secureHeaders(config));
    app.get('/', (_req, res) => {
        res.send('ok');
    });

    const res = await supertest(app).get('/').expect(200);
    const policy = res.headers['content-security-policy'] as string;
    const directive = (name: string): string[] => {
        const found = policy
            .split(';')
            .map((part) => part.trim().split(/\s+/))
            .find(([directiveName]) => directiveName === name);
        return found ? found.slice(1) : [];
    };
    return { fontSrc: directive('font-src'), styleSrc: directive('style-src') };
};

test('includes the Google font hosts in fontSrc and styleSrc by default', async () => {
    const { fontSrc, styleSrc } = await getCsp();

    for (const host of GOOGLE_FONT_HOSTS) {
        expect(fontSrc).toContain(host);
        expect(styleSrc).toContain(host);
    }
});

test('includes the Google font hosts when selfHostedFonts is explicitly off', async () => {
    const { fontSrc, styleSrc } = await getCsp(false);

    for (const host of GOOGLE_FONT_HOSTS) {
        expect(fontSrc).toContain(host);
        expect(styleSrc).toContain(host);
    }
});

test('leaves the Google font hosts out of fontSrc and styleSrc when selfHostedFonts is on', async () => {
    const { fontSrc, styleSrc } = await getCsp(true);

    for (const host of GOOGLE_FONT_HOSTS) {
        expect(fontSrc).not.toContain(host);
        expect(styleSrc).not.toContain(host);
    }
    expect(fontSrc).toContain("'self'");
    expect(fontSrc).toContain('cdn.getunleash.io');
    expect(styleSrc).toContain("'self'");
    expect(styleSrc).toContain('cdn.getunleash.io');
    expect(styleSrc).toContain('data:');
});
