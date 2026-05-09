export type NormalizedSearchResponse =
  | {
      success: true;
      type: "mobile";
      results: Array<{
        name: string;
        phone: string;
        altPhone: string | null;
        address: string | null;
        operator: string | null;
        fatherName?: string | null;
        id?: string | null;
        email?: string | null;
      }>;
    }
  | {
      success: true;
      type: "ration";
      cardInfo: {
        address: string;
        cardType: string;
        district: string;
        issueDate: string;
        scheme: string;
        state: string;
      };
      members: Array<{
        memberId: string;
        memberName: string;
        gender: string;
        relationship: string;
        ekycStatus: string;
        uidMasked: string;
      }>;
    }
  | { success: false; message: string };
