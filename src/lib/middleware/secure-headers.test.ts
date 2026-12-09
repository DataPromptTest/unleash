import express from 'express';
import request from 'supertest';
import secureHeaders from './secure-headers.js';
import { createTestConfig } from '../../test/config/test-config.js';

const GOOGLE_FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

const getCsp = async (selfHostedFonts?: boolean): Promise<string> => {
    const config = createTestConfig({
        secureHeaders: true,
        server: selfHostedFonts === undefined ? {} : { selfHostedFonts },
    });
    const app = express();
    app.use(secureHeaders(config));
    app.get('/', (_req, res) => {
        res.send('ok');
    });
    const res = await request(app).get('/').expect(200);
    return res.headers['content-security-policy'];
};

const directive = (csp: string, name: string): string[] => {
    const found = csp
        .split(';')
        .map((part) => part.trim().split(/\s+/))
        .find(([directiveName]) => directiveName === name);
    return found ? found.slice(1) : [];
};

test('includes the Google font hosts in font-src and style-src by default', async () => {
    const csp = await getCsp();

    for (const host of GOOGLE_FONT_HOSTS) {
        expect(directive(csp, 'font-src')).toContain(host);
        expect(directive(csp, 'style-src')).toContain(host);
    }
});

test('includes the Google font hosts when selfHostedFonts is explicitly off', async () => {
    const csp = await getCsp(false);

    for (const host of GOOGLE_FONT_HOSTS) {
        expect(directive(csp, 'font-src')).toContain(host);
        expect(directive(csp, 'style-src')).toContain(host);
    }
});

test('leaves the Google font hosts out of the CSP when selfHostedFonts is on', async () => {
    const csp = await getCsp(true);

    expect(directive(csp, 'font-src')).toContain("'self'");
    expect(directive(csp, 'style-src')).toContain("'self'");
    for (const host of GOOGLE_FONT_HOSTS) {
        expect(directive(csp, 'font-src')).not.toContain(host);
        expect(directive(csp, 'style-src')).not.toContain(host);
        expect(csp).not.toContain(host);
    }
});
