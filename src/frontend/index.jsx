import React, { useEffect, useRef, useState } from 'react';
import ForgeReconciler, {
  Button,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Tag,
  Text,
  TextArea,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const REFRESH_INTERVAL = 15000;
const SEVERITY_APPEARANCES = {
  'SEV-1': 'removed',
  'SEV-3': 'new',
  'SEV-4': 'default',
};
const SEVERITY_OPTIONS = ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'].map((severity) => ({
  label: severity,
  value: severity,
}));

const SeverityBadge = ({ severity }) => {
  if (severity === 'SEV-2') {
    return <Tag color="yellow">{severity}</Tag>;
  }
  return <Lozenge appearance={SEVERITY_APPEARANCES[severity]}>{severity}</Lozenge>;
};

const formatElapsedDuration = (openedAt, now) => {
  const startedAt = Date.parse(openedAt);
  if (!Number.isFinite(startedAt)) {
    return '00:00:00';
  }

  const elapsedSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const days = Math.floor(elapsedSeconds / 86400);
  const hours = Math.floor((elapsedSeconds % 86400) / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;
  const clock = [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
  return days > 0 ? `${days} j ${clock}` : clock;
};

const App = () => {
  const [incident, setIncident] = useState(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now());
  const mutationInProgress = useRef(false);

  useEffect(() => {
    const timerId = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timerId);
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (mutationInProgress.current) {
        return;
      }

      try {
        const latestIncident = await invoke('getIncident');
        if (active) {
          setIncident(latestIncident);
          setError('');
        }
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : String(requestError));
        }
      }
    };

    refresh();
    const intervalId = setInterval(refresh, REFRESH_INTERVAL);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, []);

  const runMutation = async (resolverName, payload) => {
    if (mutationInProgress.current) {
      return;
    }

    mutationInProgress.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const updatedIncident = await invoke(resolverName, payload);
      setIncident(updatedIncident);
      if (resolverName === 'addUpdate') {
        setDraft('');
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      mutationInProgress.current = false;
      setBusy(false);
    }
  };

  const publishSummary = async () => {
    if (mutationInProgress.current) {
      return;
    }

    mutationInProgress.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await invoke('publishSummary');
      setNotice(`Résumé publié dans les commentaires de ${result.issueKey}.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      mutationInProgress.current = false;
      setBusy(false);
    }
  };

  if (!incident) {
    return (
      <Stack>
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : <Spinner />}
      </Stack>
    );
  }

  const canEscalate = incident.status !== 'Resolved' && incident.severity !== 'SEV-1';

  return (
    <Stack>
      <Heading>War Room</Heading>

      <SectionMessage appearance={incident.status === 'Resolved' ? 'confirmation' : 'information'}>
        <Inline>
          <Text>Statut : {incident.status === 'Resolved' ? 'Résolu' : 'En cours'}</Text>
          <SeverityBadge severity={incident.severity} />
          <Text>Pont : {incident.bridgeOpen ? 'Ouvert' : 'Fermé'}</Text>
        </Inline>
      </SectionMessage>

      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      {notice ? <SectionMessage appearance="confirmation">{notice}</SectionMessage> : null}

      <Inline>
        <Text>Durée depuis l’ouverture :</Text>
        <Lozenge>{formatElapsedDuration(incident.openedAt, now)}</Lozenge>
      </Inline>

      <Heading size="small">Sévérité</Heading>
      <Select
        isDisabled={busy || incident.status === 'Resolved'}
        options={SEVERITY_OPTIONS}
        value={SEVERITY_OPTIONS.find((option) => option.value === incident.severity)}
        onChange={(option) => {
          if (option) {
            runMutation('updateSeverity', { severity: option.value });
          }
        }}
      />

      <Heading size="small">Actions rapides</Heading>
      <Inline>
        <Button
          isDisabled={busy || !canEscalate}
          onClick={() => runMutation('performAction', { action: 'escalate' })}
        >
          Escalader
        </Button>
        <Button
          isDisabled={busy || incident.bridgeOpen || incident.status === 'Resolved'}
          onClick={() => runMutation('performAction', { action: 'openBridge' })}
        >
          Ouvrir le pont
        </Button>
        <Button
          isDisabled={busy || incident.status === 'Resolved'}
          onClick={() => runMutation('performAction', { action: 'resolve' })}
        >
          Résoudre
        </Button>
      </Inline>
      <Text>
        L’ouverture du pont est enregistrée dans cet incident; elle ne provisionne pas de
        conférence externe.
      </Text>

      <Heading size="small">Chronologie</Heading>
      <TextArea
        isDisabled={busy || incident.status === 'Resolved'}
        placeholder="Ajouter une mise à jour opérationnelle…"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <Button
        isDisabled={busy || incident.status === 'Resolved' || draft.trim() === ''}
        onClick={() => runMutation('addUpdate', { message: draft })}
      >
        Ajouter la mise à jour
      </Button>
      {incident.timeline.length === 0 ? (
        <Text>Aucun événement enregistré pour le moment.</Text>
      ) : (
        <Stack>
          {[...incident.timeline].reverse().map((event) => (
            <Stack key={event.id}>
              <Text>{new Date(event.timestamp).toLocaleString()}</Text>
              <Text>{event.message}</Text>
            </Stack>
          ))}
        </Stack>
      )}
      <Button isDisabled={busy} onClick={publishSummary}>
        Publier le résumé dans les commentaires Jira
      </Button>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
