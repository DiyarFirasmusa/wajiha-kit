import { HttpResponse, http } from 'msw';
import { useState } from 'react';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Button } from '@/shared/components/ui/button';
import { endpoints } from '@/shared/constants/api';
import { PERMS } from '@/shared/constants/permissions';
import { loadFeatureLocale } from '@/shared/lib/i18n/i18n';
import { signIn } from '@/test/fixtures/auth';
import { tt } from '@/test/i18n';
import { api } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';
import { renderWithProviders, screen, waitFor } from '@/test/render';
import type { WarehouseDialogState } from '../../hooks/form/use-warehouse-form-dialog';
import { makeWarehouse } from '../../warehouse-test-utils';
import { WarehouseFormDialog } from './warehouse-form-dialog';

function Harness() {
  const [mode, setMode] = useState<WarehouseDialogState>({ kind: 'closed' });
  return (
    <>
      <Button
        onClick={() => {
          setMode({ kind: 'create' });
        }}
      >
        open create
      </Button>
      <Button
        onClick={() => {
          setMode({ kind: 'edit', warehouseId: 'wh-1' });
        }}
      >
        open edit
      </Button>
      {mode.kind === 'closed' ? null : (
        <WarehouseFormDialog
          key={mode.kind}
          mode={mode}
          onClose={() => {
            setMode({ kind: 'closed' });
          }}
        />
      )}
    </>
  );
}

describe('WarehouseFormDialog', () => {
  beforeAll(async () => {
    await loadFeatureLocale('dashboard/warehouses');
  });

  beforeEach(() => {
    signIn({ permissions: [PERMS.warehouse.create, PERMS.warehouse.update] });
    // Edit loads the record by id.
    server.use(
      http.get(api(endpoints.warehouses.detail(':id')), () =>
        HttpResponse.json(makeWarehouse()),
      ),
    );
  });

  it('shows the required-field message when the name is cleared', async () => {
    const { user } = renderWithProviders(<Harness />);
    await user.click(screen.getByRole('button', { name: 'open create' }));

    const name = await screen.findByLabelText(
      new RegExp(tt('warehouses.dialog.name')),
    );
    await user.type(name, 'x');
    await user.clear(name);

    expect(
      await screen.findByText(tt('warehouses.validation.name')),
    ).toBeInTheDocument();
  });

  it('shows the required-field message when the code is cleared', async () => {
    const { user } = renderWithProviders(<Harness />);
    await user.click(screen.getByRole('button', { name: 'open create' }));

    const code = await screen.findByLabelText(
      new RegExp(tt('warehouses.dialog.code')),
    );
    await user.type(code, 'x');
    await user.clear(code);

    expect(
      await screen.findByText(tt('warehouses.validation.code')),
    ).toBeInTheDocument();
  });

  it('POSTs the trimmed payload on create and closes', async () => {
    let body: unknown;
    server.use(
      http.post(api(endpoints.warehouses.create), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeWarehouse(), { status: 201 });
      }),
    );
    const { user } = renderWithProviders(<Harness />);

    await user.click(screen.getByRole('button', { name: 'open create' }));
    await user.type(
      await screen.findByLabelText(new RegExp(tt('warehouses.dialog.name'))),
      '  North depot  ',
    );
    await user.type(
      screen.getByLabelText(new RegExp(tt('warehouses.dialog.code'))),
      'wh-09',
    );
    await user.type(
      screen.getByLabelText(new RegExp(tt('warehouses.dialog.address'))),
      '  Karbala, industrial zone ',
    );
    await user.click(
      screen.getByRole('button', { name: tt('warehouses.dialog.save') }),
    );

    await waitFor(() => {
      expect(body).toEqual({
        name: 'North depot',
        code: 'wh-09',
        address: 'Karbala, industrial zone',
        isTransit: false,
        isActive: true,
      });
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('prefills the form and PUTs the full payload to the row id on edit', async () => {
    let url = '';
    let body: unknown;
    server.use(
      http.put(api(endpoints.warehouses.update(':id')), async ({ request }) => {
        url = request.url;
        body = await request.json();
        return HttpResponse.json(makeWarehouse());
      }),
    );
    const { user } = renderWithProviders(<Harness />);

    await user.click(screen.getByRole('button', { name: 'open edit' }));
    expect(
      await screen.findByLabelText(new RegExp(tt('warehouses.dialog.name'))),
    ).toHaveValue('Baghdad central warehouse');
    await user.click(
      screen.getByRole('button', { name: tt('warehouses.dialog.save') }),
    );

    await waitFor(() => {
      expect(url).toBe(api(endpoints.warehouses.update('wh-1')));
    });
    expect(body).toEqual({
      name: 'Baghdad central warehouse',
      code: 'BGD-01',
      address: 'Baghdad, industrial zone',
      managerUserId: '6f1d2c3a-0000-4000-8000-000000000001',
      isTransit: false,
      isActive: true,
    });
  });

  it('locks the code field while editing and keeps it editable on create', async () => {
    const { user } = renderWithProviders(<Harness />);

    await user.click(screen.getByRole('button', { name: 'open create' }));
    expect(
      await screen.findByLabelText(new RegExp(tt('warehouses.dialog.code'))),
    ).toBeEnabled();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'open edit' }));
    expect(
      await screen.findByLabelText(new RegExp(tt('warehouses.dialog.code'))),
    ).toBeDisabled();
  });

  it('requires the address', async () => {
    const { user } = renderWithProviders(<Harness />);

    await user.click(screen.getByRole('button', { name: 'open create' }));
    await user.type(
      await screen.findByLabelText(new RegExp(tt('warehouses.dialog.name'))),
      'North depot',
    );
    await user.type(
      screen.getByLabelText(new RegExp(tt('warehouses.dialog.code'))),
      'WH-09',
    );

    await user.click(
      screen.getByRole('button', { name: tt('warehouses.dialog.save') }),
    );
    expect(
      await screen.findByText(tt('warehouses.validation.address')),
    ).toBeInTheDocument();
  });
});
