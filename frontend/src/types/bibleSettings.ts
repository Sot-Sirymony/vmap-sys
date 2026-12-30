// V140 (BRD V140.0.0): the YouVersion connection as an admin sees it. The key itself never comes back.
export type BibleSettings = {
  keySource: 'DATABASE' | 'ENVIRONMENT' | 'NONE';
  keyReadable: boolean;
  keyLast4: string | null;
  keyUpdatedAt: string | null;
  keyUpdatedBy: string | null;
  khmerVersionId: number;
  useForKhmer: boolean;
  lastTestAt: string | null;
  lastTestOk: boolean | null;
  lastTestMessage: string | null;
};
