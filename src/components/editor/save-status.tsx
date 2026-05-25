export type SaveStatusValue =
  | "dirty"
  | "saving-draft"
  | "draft-saved"
  | "draft-failed"
  | "saving-version"
  | "version-failed"
  | "version-saved";

const label: Record<SaveStatusValue, string> = {
  dirty: "有未保存更改",
  "saving-draft": "正在保存草稿",
  "draft-saved": "草稿已保存",
  "draft-failed": "草稿保存失败",
  "saving-version": "正在保存版本",
  "version-failed": "版本保存失败",
  "version-saved": "版本已保存",
};

export function SaveStatus({ value }: { value: SaveStatusValue }) {
  return <span className={`save-status save-status--${value}`}>{label[value]}</span>;
}
