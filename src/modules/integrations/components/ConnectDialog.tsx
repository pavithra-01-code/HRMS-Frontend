import { ShieldCheck } from 'lucide-react';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { AUTH_METHOD_LABELS, SYNC_FREQUENCY_OPTIONS } from '../constants/integrations.constants';
import { useConnectIntegration } from '../hooks/useIntegrations';
import {
  createConnectSchema,
  type ConnectInput,
  type ConnectValues,
} from '../schemas/integrations.schema';
import type { Connector } from '../types/integrations.types';
import { isConnected } from '../utils/integrationStats';

import { ConnectorLogo } from './ConnectorCard';

interface ConnectDialogProps {
  connector: Connector | null;
  onOpenChange: (open: boolean) => void;
}

export function ConnectDialog({ connector, onOpenChange }: ConnectDialogProps) {
  const reconnecting = connector !== null && isConnected(connector);
  return (
    <FormDialog
      open={connector !== null}
      onOpenChange={onOpenChange}
      title={`${reconnecting ? 'Reconnect' : 'Connect'} ${connector?.name ?? ''}`}
      description={connector ? AUTH_METHOD_LABELS[connector.authMethod] : undefined}
    >
      {connector && <ConnectForm connector={connector} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function ConnectForm({ connector, onClose }: { connector: Connector; onClose: () => void }) {
  const connect = useConnectIntegration();
  const form = useZodForm<ConnectInput, ConnectValues>(
    createConnectSchema(connector.configFields),
    { defaultValues: { syncFrequency: connector.syncFrequency, config: connector.config } },
  );
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await connect.mutateAsync({ connector, ...values });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <div className="flex items-center gap-3 rounded-xl border p-3">
          <ConnectorLogo connector={connector} />
          <p className="min-w-0 text-xs text-muted-foreground">{connector.description}</p>
        </div>
        {connector.configFields.map((field) => (
          <TextField
            key={field.key}
            name={`config.${field.key}`}
            label={field.label}
            required
            placeholder={field.placeholder}
            type={field.kind === 'EMAIL' ? 'email' : 'text'}
            autoComplete="off"
          />
        ))}
        <SelectField
          name="syncFrequency"
          label="Sync frequency"
          required
          options={SYNC_FREQUENCY_OPTIONS}
        />
        <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          <ShieldCheck className="mt-px size-4 shrink-0 text-success" aria-hidden />
          {connector.authMethod === 'OAUTH'
            ? 'Credentials are exchanged via OAuth: an administrator of the other system approves access, and the tokens are stored on the server.'
            : 'Credentials are stored on the server and set up with our support team. Never paste passwords, keys or certificates here.'}
        </p>
        <FormActions
          submitLabel={isConnected(connector) ? 'Reconnect' : 'Connect'}
          onCancel={onClose}
          pending={connect.isPending}
        />
      </form>
    </FormProvider>
  );
}
