import {
  Action,
  ActionPanel,
  Color,
  Icon,
  LaunchType,
  List,
  launchCommand,
} from "@raycast/api";

/**
 * Shown as a regular row when a search finds nothing. Make tokens are bound to one
 * organization, so a scenario that is not found often lives in an organization
 * without a stored token.
 */
export function MissingOrgRow({ isSyncing = false }: { isSyncing?: boolean }) {
  return (
    <List.Item
      id="missing-org-hint"
      title="No results found"
      subtitle="Perhaps it's in another organization? Add an organization-scoped API key"
      icon={{ source: Icon.Key, tintColor: Color.SecondaryText }}
      accessories={
        isSyncing
          ? [{ tag: { value: "Still indexing", color: Color.Orange } }]
          : []
      }
      actions={
        <ActionPanel>
          <Action
            title="Add Organization API Key"
            icon={Icon.Key}
            onAction={() =>
              launchCommand({
                name: "manage-tokens",
                type: LaunchType.UserInitiated,
              })
            }
          />
        </ActionPanel>
      }
    />
  );
}
