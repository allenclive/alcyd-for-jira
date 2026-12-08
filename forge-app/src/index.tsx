import React from 'react';
import ForgeUI, { render, IssuePanel, Text, useProductContext } from '@forge/ui';

const App = () => {
  const context = useProductContext();
  // Astuce pour contourner le typage strict de Forge sans planter
  const issueKey = (context as any)?.extension?.issue?.key || (context as any)?.platformContext?.issueKey || 'INCONNU';

  return (
    <IssuePanel>
      <Text>ALCYD - Ticket: {issueKey}</Text>
      <Text>Categorie: EN_ATTENTE</Text>
      <Text>Action: ANALYSE_EN_COURS</Text>
      <Text>Priorite: MEDIUM</Text>
    </IssuePanel>
  );
};

export const run = render(<App />);

export async function onTicketCreated(event: any) {
  const issue = event.issue;
  console.log(`ALCYD: Ticket ${issue.key} created.`);
  return { status: 'ok' };
}