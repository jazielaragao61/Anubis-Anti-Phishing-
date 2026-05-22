import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import axios from 'axios';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

describe('App Component', () => {
  beforeEach(() => {
    mockedAxios.get.mockImplementation(async (url) => {
      if (url === '/api/status') {
        return {
          data: {
            status: "online",
            engine: "Anubis Core v2 (Test Mode)",
            monitoring: true,
            stats: { phishDetected: 100, phishImageDetected: 5, emailsTrashed: 42, lastCheck: "now" }
          }
        };
      }
      if (url === '/api/blacklist/urls' || url === '/api/blacklist/emails') {
        return { data: [] };
      }
      return { data: {} };
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders the Dashboard view by default', async () => {
    render(<App />);
    expect(screen.getAllByText(/Anubis/i).length).toBeGreaterThan(0);
    
    // Wait for the status to be fetched and rendered
    await waitFor(() => {
      expect(screen.getByText(/Neural Surveillance Dashboard/i)).toBeInTheDocument();
    });
  });
});
