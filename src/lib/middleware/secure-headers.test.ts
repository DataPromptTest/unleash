import express from 'express';
import supertest from 'supertest';
import { createTestConfig } from '../../test/config/test-config.js';
import secureHeaders from './secure-headers.js';
import type { IServerOption } from '../types/option.js';

const GOOGLE_FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

const getPolicy = async (server: Partial<IServerOption> = {}) => {
    const config = createTestConfig({ secureHeaders: true, server });
    const app = express();
    app.use(secureHeaders(config));
    app.get('/', (_req, res) => {
        res.send('ok');
    });

    const res = await supertest(app).get('/').expect(200);
    return res.headers['content-security-policy'] as string;
};

const directive = (policy: string, name: string): string[] => {
    const found = policy
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${name} `));
    return found ? found.split(' ').slice(1) : [];
};

test('allows the Google font hosts in font-src and style-src by default', async () => {
    const policy = await getPolicy();

    for (const host of GOOGLE_FONT_HOSTS) {
        expect(directive(policy, 'font-src')).toContain(host);
        expect(directive(policy, 'style-src')).toContain(host);
    }
});

test('leaves the Google font hosts out of the CSP when selfHostedFonts is on', async () => {
    const policy = await getPolicy({ selfHostedFonts: true });

    for (const host of GOOGLE_FONT_HOSTS) {
        expect(policy).not.toContain(host);
    }
    expect(directive(policy, 'font-src')).toContain("'self'");
    expect(directive(policy, 'style-src')).toContain("'self'");
});

test('keeps the other font-src and style-src entries when selfHostedFonts is on', async () => {
    const policy = await getPolicy({ selfHostedFonts: true });

    expect(directive(policy, 'font-src')).toEqual([
        "'self'",
        'cdn.getunleash.io',
    ]);
    expect(directive(policy, 'style-src')).toContain('cdn.getunleash.io');
    expect(directive(policy, 'style-src')).toContain('data:');
});
