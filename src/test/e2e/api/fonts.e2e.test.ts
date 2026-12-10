import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    type IUnleashTest,
    setupAppWithCustomConfig,
} from '../helpers/test-helper.js';
import dbInit, { type ITestDb } from '../helpers/database-init.js';
import getLogger from '../../fixtures/no-logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let app: IUnleashTest;
let db: ITestDb;
let publicFolder: string;

beforeAll(async () => {
    // loadIndexHTML requires an index.html in publicFolder and serve-favicon
    // stats favicon.ico at startup, so use a temp folder that holds both plus
    // a copy of the committed font folders (Sen and Material Symbols).
    publicFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'unleash-fonts-'));
    fs.writeFileSync(
        path.join(publicFolder, 'index.html'),
        '<!doctype html><html><head></head><body></body></html>',
    );
    fs.copyFileSync(
        path.join(__dirname, '../../../../frontend/public/favicon.ico'),
        path.join(publicFolder, 'favicon.ico'),
    );
    fs.cpSync(
        path.join(__dirname, '../../../../frontend/public/fonts'),
        path.join(publicFolder, 'fonts'),
        { recursive: true },
    );

    db = await dbInit('fonts_api', getLogger);
    app = await setupAppWithCustomConfig(
        db.stores,
        { publicFolder },
        db.rawDatabase,
    );
});

afterAll(async () => {
    await app?.destroy();
    await db?.destroy();
    fs.rmSync(publicFolder, { recursive: true, force: true });
});

test('serves the self-hosted Sen stylesheet with an immutable cache policy', async () => {
    const res = await app.request
        .get('/fonts/sen/v1/sen.css')
        .expect('Content-Type', /text\/css/)
        .expect(200);

    expect(res.headers['cache-control']).toContain('immutable');
    expect(res.headers['cache-control']).toContain('max-age=31536000');
    expect(res.text).toContain('src:');
    expect(res.text).toContain('sen-variable.woff2');
});

test('serves the self-hosted Sen font file with an immutable cache policy', async () => {
    const res = await app.request
        .get('/fonts/sen/v1/sen-variable.woff2')
        .expect('Content-Type', /font\/woff2/)
        .expect(200);

    expect(res.headers['cache-control']).toContain('immutable');
    expect(res.headers['cache-control']).toContain('max-age=31536000');
});

test('serves the self-hosted Material Symbols stylesheet with an immutable cache policy', async () => {
    const res = await app.request
        .get(
            '/fonts/material-symbols-outlined/v1/material-symbols-outlined.css',
        )
        .expect('Content-Type', /text\/css/)
        .expect(200);

    expect(res.headers['cache-control']).toContain('immutable');
    expect(res.headers['cache-control']).toContain('max-age=31536000');
    expect(res.text).toContain('Material Symbols Outlined');
    expect(res.text).toContain('material-symbols-outlined.woff2');
});

test('serves the self-hosted Material Symbols font file with an immutable cache policy', async () => {
    const res = await app.request
        .get(
            '/fonts/material-symbols-outlined/v1/material-symbols-outlined.woff2',
        )
        .expect('Content-Type', /font\/woff2/)
        .expect(200);

    expect(res.headers['cache-control']).toContain('immutable');
    expect(res.headers['cache-control']).toContain('max-age=31536000');
});
