/**
 * @vitest-environment node
 */
import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { app } from './server';

describe('API Routes', () => {
  it('GET /api/status should return system status', async () => {
    const response = await request(app).get('/api/status');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'online');
    expect(response.body).toHaveProperty('monitoring', true);
  });

  it('GET /api/blacklist/emails should return array of emails', async () => {
    const response = await request(app).get('/api/blacklist/emails');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBeTruthy();
  });

  describe('POST /api/scan', () => {
    it('should return CLEAN for normal text', async () => {
      const response = await request(app)
        .post('/api/scan')
        .send({ content: 'Olá, tudo bem com a equipe? Segue o anexo solicitado.' });
      
      expect(response.status).toBe(200);
      expect(response.body.judgment).toBe('CLEAN');
      expect(response.body.score).toBe(0);
    });

    it('should return SUSPICIOUS for text with some triggers', async () => {
      const response = await request(app)
        .post('/api/scan')
        .send({ content: 'Por favor atualizar seu login urgente' });
      
      expect(response.status).toBe(200);
      expect(response.body.judgment).toBe('THREAT'); // score: atualizar(2) + login(2) + urgente(3) = 7 (THREAT)
      expect(response.body.score).toBe(7);
    });

    it('should identify blacklisted URLs', async () => {
      const response = await request(app)
        .post('/api/scan')
        .send({ content: 'Veja isso: http://update-secure.com/paypal-fixed/abc' });
      
      expect(response.status).toBe(200);
      expect(response.body.judgment).toBe('THREAT');
      expect(response.body.score).toBe(10); // paypal(3) + URL(2) + blacklist(5) = 10
    });

    it('should fail with 400 if no content is provided', async () => {
      const response = await request(app).post('/api/scan').send({});
      expect(response.status).toBe(400);
    });
  });
});
