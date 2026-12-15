import React from 'react';
import '@testing-library/jest-dom';
import { describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useAllProviders, AllProviders } from '@/mocks/setup-tests';
import { GlobalProperties } from '../global-properties';
import { SpectrogramContextProvider } from '../../hooks/use-spectrogram-context';
import nock from 'nock';

describe('GlobalProperties component', () => {
  const { getValidMetadata, wrapper: Wrapper } = useAllProviders();

  beforeEach(() => {
    nock.cleanAll();

    nock('http://localhost:3000').get('/api/config').reply(200, {
      uploadPageBlobSasUrl: 'NOT A VALID SAS URL',
      internalBranding: false,
    });
  });
  test('Renders correctly', async () => {
    const metadata = getValidMetadata();
    nock('http://localhost:3000')
      .get('/api/datasources/testaccount/testcontainer/test_file_path/meta')
      .reply(200, metadata);
    render(<GlobalProperties />, {
      wrapper: ({ children }) => (
        <AllProviders>
          <SpectrogramContextProvider
            account={metadata.getOrigin().account}
            container={metadata.getOrigin().container}
            filePath={metadata.getOrigin().file_path}
            type={metadata.getOrigin().type}
          >
            {children}
          </SpectrogramContextProvider>
        </AllProviders>
      ),
    });

    expect(await screen.findByTestId('core:datatype')).toHaveValue('cf32_le');
    expect(screen.getByTestId('core:version')).toHaveValue('0.0.2');
    expect(screen.getByTestId('core:sample_rate')).toHaveValue(String(metadata.global['core:sample_rate']));
    expect(screen.getByTestId('core:description')).toHaveValue('');
    expect(screen.getByTestId('traceability:sample_length')).toHaveValue(
      String(metadata.global['traceability:sample_length'])
    );
    expect((screen.getByTestId('traceability:origin') as HTMLTextAreaElement).value).toContain('"type": "api"');
  });
  test('setMeta is fired on value change', async () => {
    const metadata = getValidMetadata();
    nock('http://localhost:3000')
      .get('/api/datasources/testaccount/testcontainer/test_file_path/meta')
      .reply(200, metadata);
    render(<GlobalProperties />, {
      wrapper: ({ children }) => (
        <AllProviders>
          <SpectrogramContextProvider
            account={metadata.getOrigin().account}
            container={metadata.getOrigin().container}
            filePath={metadata.getOrigin().file_path}
            type={metadata.getOrigin().type}
          >
            {children}
          </SpectrogramContextProvider>
        </AllProviders>
      ),
    });
    const datatype = await screen.findByTestId('core:datatype');
    await userEvent.type(datatype, 'test1');
    await waitFor(() => expect(screen.getByTestId('core:datatype')).toHaveValue('cf32_letest1'));
  });
});
