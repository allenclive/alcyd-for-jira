import Resolver from '@forge/resolver';
import { kvs } from '@forge/kvs';
import api, { route } from '@forge/api';

const SEVERITIES = ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'];
const resolver = new Resolver();

const createIncident = () => ({
  openedAt: new Date().toISOString(),
  severity: 'SEV-3',
  status: 'Investigating',
  bridgeOpen: false,
  timeline: [],
});

const normalizeIssueKey = (value) => {
  if (typeof value !== 'string' || !/^[A-Z][A-Z0-9_]*-\d+$/i.test(value.trim())) {
    throw new Error('Une clé d’issue Jira valide est requise, par exemple OPS-123.');
  }
  return value.trim().toUpperCase();
};

const getIssueKey = (req) => {
  const issueKey = req.context?.extension?.issue?.key;
  if (typeof issueKey !== 'string' || issueKey.trim() === '') {
    throw new Error('Impossible de trouver la clé de l’issue Jira.');
  }
  return normalizeIssueKey(issueKey);
};

const getStorageKey = (issueKey) => `war-room:${issueKey}`;

const getIncident = async (issueKey) => {
  const storageKey = getStorageKey(issueKey);
  const savedIncident = await kvs.get(storageKey);
  if (!savedIncident) {
    const newIncident = createIncident();
    await kvs.set(storageKey, newIncident);
    return newIncident;
  }

  if (!savedIncident.openedAt) {
    const firstEvent = savedIncident.timeline?.[0];
    const migratedIncident = {
      ...savedIncident,
      openedAt: firstEvent?.timestamp ?? new Date().toISOString(),
    };
    await kvs.set(storageKey, migratedIncident);
    return migratedIncident;
  }

  return savedIncident;
};

const saveIncident = async (issueKey, incident) => {
  await kvs.set(getStorageKey(issueKey), incident);
  return incident;
};

const addTimelineEvent = (incident, message) => ({
  ...incident,
  timeline: [
    ...incident.timeline,
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      timestamp: new Date().toISOString(),
      message,
    },
  ],
});

const formatDuration = (totalSeconds) => {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const clock = [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
  return days > 0 ? `${days} j ${clock}` : clock;
};

const createIncidentReport = (issueKey, incident) => {
  const openedAt = new Date(incident.openedAt);
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - openedAt.getTime()) / 1000));
  return {
    issueKey,
    severity: incident.severity,
    status: incident.status,
    bridgeOpen: incident.bridgeOpen,
    openedAt: incident.openedAt,
    duration: formatDuration(elapsedSeconds),
    timeline: incident.timeline,
  };
};

const buildSummaryText = (report) => [
  'Résumé exécutif',
  `Issue : ${report.issueKey}`,
  `Sévérité : ${report.severity}`,
  `Statut : ${report.status === 'Resolved' ? 'Résolu' : 'En cours'}`,
  `Ouverture : ${new Date(report.openedAt).toLocaleString('fr-FR')}`,
  `Durée : ${report.duration}`,
  `Pont d’incident : ${report.bridgeOpen ? 'Ouvert' : 'Fermé'}`,
  '',
  'Chronologie',
  ...(report.timeline.length > 0
    ? report.timeline.map((event) =>
        `• ${new Date(event.timestamp).toLocaleString('fr-FR')} — ${event.message}`,
      )
    : ['Aucun événement enregistré.']),
  '',
  'Post-Mortem',
  'Impact : Non documenté.',
  'Cause racine : Non documentée.',
  `Résolution : ${report.status === 'Resolved' ? 'L’incident est marqué comme résolu; les détails sont à confirmer.' : 'Incident en cours; les détails de remédiation sont à confirmer.'}`,
  'Leçons apprises : À compléter après analyse.',
  'Actions de suivi : À définir.',
].join('\n');

const summaryToAdf = (summary) => {
  const headings = new Set(['Résumé exécutif', 'Chronologie', 'Post-Mortem']);
  return {
    type: 'doc',
    version: 1,
    content: summary.split('\n').map((line) => {
      if (headings.has(line)) {
        return {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: line }],
        };
      }
      if (line.startsWith('• ')) {
        return {
          type: 'bulletList',
          content: [{
            type: 'listItem',
            content: [{
              type: 'paragraph',
              content: [{ type: 'text', text: line.slice(2) }],
            }],
          }],
        };
      }
      return {
        type: 'paragraph',
        content: [{ type: 'text', text: line || ' ' }],
      };
    }),
  };
};

const ensureIssueReadable = async (issueKey) => {
  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=key`,
  );
  if (!response.ok) {
    throw new Error(`Impossible de lire l’issue Jira ${issueKey} (HTTP ${response.status}).`);
  }
};

resolver.define('getIncident', async (req) => getIncident(getIssueKey(req)));

resolver.define('updateSeverity', async (req) => {
  const issueKey = getIssueKey(req);
  const severity = req.payload?.severity;
  if (!SEVERITIES.includes(severity)) {
    throw new Error('Le niveau de sévérité fourni est invalide.');
  }

  const incident = await getIncident(issueKey);
  const updatedIncident = addTimelineEvent(
    { ...incident, severity },
    `Sévérité définie sur ${severity}.`,
  );
  return saveIncident(issueKey, updatedIncident);
});

resolver.define('addUpdate', async (req) => {
  const issueKey = getIssueKey(req);
  const message = req.payload?.message;
  if (typeof message !== 'string' || message.trim() === '') {
    throw new Error('Saisissez une mise à jour avant de l’ajouter.');
  }
  if (message.trim().length > 2000) {
    throw new Error('Une mise à jour ne peut pas dépasser 2 000 caractères.');
  }

  const incident = await getIncident(issueKey);
  return saveIncident(issueKey, addTimelineEvent(incident, message.trim()));
});

resolver.define('performAction', async (req) => {
  const issueKey = getIssueKey(req);
  const action = req.payload?.action;
  const incident = await getIncident(issueKey);

  if (incident.status === 'Resolved') {
    throw new Error('Cet incident est déjà résolu.');
  }

  let updatedIncident;
  if (action === 'escalate') {
    const severityIndex = SEVERITIES.indexOf(incident.severity);
    if (severityIndex <= 0) {
      throw new Error('Cet incident est déjà au niveau SEV-1.');
    }
    const severity = SEVERITIES[severityIndex - 1];
    updatedIncident = addTimelineEvent(
      { ...incident, severity },
      `Incident escaladé au niveau ${severity}.`,
    );
  } else if (action === 'openBridge') {
    if (incident.bridgeOpen) {
      throw new Error('Le pont d’incident est déjà marqué comme ouvert.');
    }
    updatedIncident = addTimelineEvent(
      { ...incident, bridgeOpen: true },
      'Pont d’incident marqué comme ouvert.',
    );
  } else if (action === 'resolve') {
    updatedIncident = addTimelineEvent(
      { ...incident, status: 'Resolved' },
      'Incident résolu.',
    );
  } else {
    throw new Error('Cette action d’incident n’est pas reconnue.');
  }

  return saveIncident(issueKey, updatedIncident);
});

resolver.define('publishSummary', async (req) => {
  const issueKey = getIssueKey(req);
  const incident = await getIncident(issueKey);
  const report = createIncidentReport(issueKey, incident);
  const summary = buildSummaryText(report);
  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}/comment`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ body: summaryToAdf(summary) }),
    },
  );

  if (!response.ok) {
    throw new Error(`Impossible de publier le résumé sur ${issueKey} (HTTP ${response.status}).`);
  }
  return { issueKey };
});

export const rovoIncidentSummary = async (payload) => {
  const rawIssueKey = payload?.issueKey ?? payload?.context?.jira?.issueKey;
  const issueKey = normalizeIssueKey(
    typeof rawIssueKey === 'string' ? rawIssueKey : String(rawIssueKey ?? ''),
  );
  await ensureIssueReadable(issueKey);

  const incident = await getIncident(issueKey);
  const report = createIncidentReport(issueKey, incident);
  return {
    ...report,
    structuredDraft: buildSummaryText(report),
  };
};

export const handler = resolver.getDefinitions();
