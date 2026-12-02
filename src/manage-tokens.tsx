import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Form,
  Icon,
  List,
  Toast,
  confirmAlert,
  openExtensionPreferences,
  showToast,
  useNavigation,
} from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { ReactElement } from "react";
import { detectToken } from "./auth/detect.js";
import {
  StoredToken,
  addStoredToken,
  getLegacyCredential,
  loadStoredTokens,
  removeStoredToken,
} from "./auth/tokens.js";

export default function ManageTokens() {
  const { data: tokens, isLoading, revalidate } = usePromise(loadStoredTokens);
  const legacy = getLegacyCredential();

  const addAction = (
    <Action.Push
      title="Add Organization-Scoped Token"
      icon={Icon.Plus}
      shortcut={{ modifiers: ["cmd"], key: "n" }}
      target={<AddTokenForm onAdded={revalidate} />}
    />
  );

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search organizations...">
      <List.Item
        title="Add Organization-Scoped Token"
        subtitle="Make issues one API token per organization"
        icon={{ source: Icon.Plus, tintColor: Color.Green }}
        actions={<ActionPanel>{addAction}</ActionPanel>}
      />
      <List.Section
        title="Organization Tokens"
        subtitle={tokens ? String(tokens.length) : undefined}
      >
        {(tokens ?? []).map((t) => (
          <TokenItem
            key={t.id}
            token={t}
            addAction={addAction}
            onRemoved={revalidate}
          />
        ))}
      </List.Section>
      {legacy && (
        <List.Section title="Legacy Global Token">
          <List.Item
            title="Global token (legacy)"
            subtitle="Used for organizations without their own token until Make retires global tokens"
            icon={{ source: Icon.Clock, tintColor: Color.Orange }}
            accessories={[{ tag: legacy.zone }]}
            actions={
              <ActionPanel>
                <Action
                  title="Open Extension Preferences"
                  icon={Icon.Gear}
                  onAction={openExtensionPreferences}
                />
                {addAction}
              </ActionPanel>
            }
          />
        </List.Section>
      )}
    </List>
  );
}

function TokenItem({
  token,
  addAction,
  onRemoved,
}: {
  token: StoredToken;
  addAction: ReactElement;
  onRemoved: () => void;
}) {
  const title =
    token.organizationName ?? `Organization ${token.organizationId}`;

  async function remove() {
    const confirmed = await confirmAlert({
      title: `Remove the token for ${title}?`,
      message:
        "Its scenarios disappear from search after the next sync. The token itself stays valid in Make.",
      primaryAction: { title: "Remove", style: Alert.ActionStyle.Destructive },
    });
    if (!confirmed) return;
    await removeStoredToken(token.id);
    await showToast({ style: Toast.Style.Success, title: "Token removed" });
    onRemoved();
  }

  return (
    <List.Item
      title={title}
      subtitle={`#${token.organizationId}`}
      icon={{ source: Icon.Building, tintColor: Color.Purple }}
      keywords={[String(token.organizationId), token.zone]}
      accessories={[
        { tag: token.zone },
        { date: new Date(token.addedAt), tooltip: "Added" },
      ]}
      actions={
        <ActionPanel>
          <Action.OpenInBrowser
            title="Open Organization in Make"
            url={`https://${token.zone}/organization/${token.organizationId}/dashboard`}
          />
          <Action
            title="Remove Token"
            icon={Icon.Trash}
            style={Action.Style.Destructive}
            shortcut={{ modifiers: ["ctrl"], key: "x" }}
            onAction={remove}
          />
          {addAction}
        </ActionPanel>
      }
    />
  );
}

function AddTokenForm({ onAdded }: { onAdded: () => void }) {
  const { pop } = useNavigation();

  async function submit(values: { token: string }) {
    const toast = await showToast({
      style: Toast.Style.Animated,
      title: "Checking token…",
    });
    try {
      const detected = await detectToken(values.token);
      await addStoredToken(detected);
      toast.style = Toast.Style.Success;
      toast.title = `Added ${detected.organizationName ?? `organization ${detected.organizationId}`}`;
      toast.message = `${detected.zone} · search resyncs on next open`;
      onAdded();
      pop();
    } catch (error) {
      toast.style = Toast.Style.Failure;
      toast.title = "Token not added";
      toast.message = error instanceof Error ? error.message : String(error);
    }
  }

  return (
    <Form
      navigationTitle="Add Organization-Scoped Token"
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Add Organization-Scoped Token"
            icon={Icon.Key}
            onSubmit={submit}
          />
        </ActionPanel>
      }
    >
      <Form.Description text="Create an API token in Make for the organization, then paste it here. The organization and zone are detected automatically." />
      <Form.PasswordField
        id="token"
        title="API Token"
        placeholder="Paste the token"
      />
    </Form>
  );
}
