import { router } from "expo-router";
import { Fragment } from "react";

import SectionCard from "./SectionCard";
import { OrgAvatar } from "./transfer/OrgSelectField";

import { LIST_INSET, ListRow, ListSeparator } from "@/components/ui/List";
import Organization from "@/lib/types/Organization";
import { useOfflineSWR } from "@/lib/useOfflineSWR";

const PREVIEW_COUNT = 4;

export function SubOrganizationRow({ subOrg }: { subOrg: Organization }) {
  return (
    <ListRow
      leading={<OrgAvatar org={subOrg} />}
      title={subOrg.name}
      onPress={() =>
        router.push({
          pathname: "/(events)/[id]",
          params: {
            id: subOrg.id,
            fallbackData: JSON.stringify(subOrg),
          },
        })
      }
    />
  );
}

export default function SubOrganizations({
  organizationId,
  enabled,
}: {
  organizationId: string;
  enabled: boolean;
}) {
  const { data: subOrganizations } = useOfflineSWR<Organization[]>(
    enabled ? `organizations/${organizationId}/sub_organizations` : null,
  );

  if (!subOrganizations || subOrganizations.length === 0) {
    return null;
  }

  return (
    <SectionCard
      title="Sub-organizations"
      onSeeAll={
        subOrganizations.length > PREVIEW_COUNT
          ? () =>
              router.push({
                pathname: "/(events)/[id]/sub-organizations",
                params: { id: organizationId },
              })
          : undefined
      }
    >
      {subOrganizations.slice(0, PREVIEW_COUNT).map((subOrg, index) => (
        <Fragment key={subOrg.id}>
          {index > 0 && <ListSeparator inset={LIST_INSET.avatar} />}
          <SubOrganizationRow subOrg={subOrg} />
        </Fragment>
      ))}
    </SectionCard>
  );
}
