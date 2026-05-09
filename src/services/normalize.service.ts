import { QueryType } from "@prisma/client";
import { NormalizedSearchResponse } from "@/types/search";
import { prisma } from "@/lib/prisma";
import { pickField } from "@/lib/pick-field";
import {
  DEFAULT_MOBILE_MAPPING,
  DEFAULT_RATION_MAPPING,
} from "@/lib/default-mappings";

function asString(value: unknown) {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return "";
}

function nullableString(value: unknown) {
  const parsed = asString(value);
  return parsed.length > 0 ? parsed : null;
}

async function getActiveMapping() {
  const preset = await prisma.mappingPreset.findFirst({
    where: {
      queryType: "MOBILE",
      isActive: true,
    },
  });

  console.log(
    "[active_mapping]",
    preset?.mappingJson
  );

  const mapping =
    (preset?.mappingJson || {}) as Record<
      string,
      string
    >;

  return {
    name:
      mapping.nameField || "name",

    phone:
      mapping.phoneField || "mobile",

    altPhone:
      mapping.altPhoneField || "alt",

    address:
      mapping.addressField || "address",

    operator:
      mapping.operatorField || "operator",

    fatherName:
      mapping.fatherNameField || "fname",

    id:
      mapping.idField || "id",

    email:
      mapping.emailField || "email",
  };
}

async function normalizeMobile(payload: unknown): Promise<NormalizedSearchResponse> {
  const raw = (payload && typeof payload === "object" ? payload : null) as { count?: unknown; results?: unknown[] } | null;
  const count = typeof raw?.count === "number" ? raw.count : Number(raw?.count ?? 0);
  const results = Array.isArray(raw?.results) ? raw.results : [];

  const mapping = await getActiveMapping();

  console.info("[mapping] active_mobile_mapping", mapping);

  if (!results.length || count === 0) {
    return { success: false, message: "No data found" };
  }

  const safeRows = results
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      return {
        name: String(
          row?.[mapping.name] ??
          row?.name ??
          "-"
        ),

        phone: String(
          row?.[mapping.phone] ??
          row?.mobile ??
          row?.phone ??
          "-"
        ),

        altPhone: String(
          row?.[mapping.altPhone] ??
          row?.alt ??
          row?.alt_phone ??
          "-"
        ),

        address: String(
          row?.[mapping.address] ??
          row?.address ??
          "-"
        ),

        operator: String(
          row?.[mapping.operator] ??
          row?.operator ??
          "-"
        ),

        fatherName: String(
          row?.[mapping.fatherName] ??
          row?.fname ??
          row?.father_name ??
          "-"
        ),

        id: String(
          row?.[mapping.id] ??
          row?.id ??
          "-"
        ),

        email: String(
          row?.[mapping.email] ??
          row?.email ??
          "-"
        ),

        raw: row,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item?.phone));

  if (!safeRows.length) return { success: false, message: "No data found" };

  return {
    success: true,
    type: "mobile",
    results: safeRows,
  };
}

function normalizeRation(payload: unknown): NormalizedSearchResponse {
  const raw = (payload && typeof payload === "object" ? payload : null) as { success?: unknown; error?: unknown; cardInfo?: unknown; members?: unknown[] } | null;
  const providerSuccess = Boolean(raw?.success);

  if (!providerSuccess || raw?.error) {
    return { success: false, message: "No data found" };
  }

  const card = (raw?.cardInfo && typeof raw.cardInfo === "object" ? raw.cardInfo : {}) as Record<string, unknown>;
  const membersRaw = Array.isArray(raw?.members) ? raw.members : [];

  const cardInfo = {
    address: asString(card?.address),
    cardType: asString(card?.cardType ?? card?.card_type),
    district: asString(card?.district),
    issueDate: asString(card?.issueDate ?? card?.issue_date),
    scheme: asString(card?.scheme),
    state: asString(card?.state),
  };

  const members = membersRaw
    .map((member) => {
      if (!member || typeof member !== "object") return null;
      const row = member as Record<string, unknown>;
      return {
        memberId: asString(row?.memberId ?? row?.member_id),
        memberName: asString(row?.memberName ?? row?.member_name ?? row?.name),
        gender: asString(row?.gender),
        relationship: asString(row?.relationship ?? row?.relation),
        ekycStatus: asString(row?.ekycStatus ?? row?.ekyc_status),
        uidMasked: asString(row?.uidMasked ?? row?.uid_masked),
      };
    })
    .filter((member): member is NonNullable<typeof member> => Boolean(member?.memberName || member?.memberId));

  const hasCardData = Object.values(cardInfo).some((value) => value.length > 0);
  if (!hasCardData && members.length === 0) {
    return { success: false, message: "No data found" };
  }

  return {
    success: true,
    type: "ration",
    cardInfo,
    members,
  };
}

export async function normalizeProviderResponse(payload: unknown, queryType: QueryType): Promise<NormalizedSearchResponse> {
  if (queryType === "MOBILE") return await normalizeMobile(payload);
  return normalizeRation(payload);
}
