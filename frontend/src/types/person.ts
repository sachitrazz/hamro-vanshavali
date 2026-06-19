export type Gender = "Male" | "Female" | "Other";
export type TreeRole = "lineage" | "spouse";

export type Address = {
  district: string;
  municipality: string;
  ward: number;
};

export type Person = {
  id: string;
  familyId: string;
  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;
  gender: Gender;
  dob: string;
  fatherId?: string;
  motherId?: string;
  spouseId?: string;
  spouseIds?: string[];
  treeRole: TreeRole;
  childrenCount: number;
  generation: number;
  generationLevel: number;
  branch: string;
  profession: string;
  education: string;
  province: string;
  district: string;
  municipality: string;
  ward: number;
  address: Address;
  isAlive: boolean;
  isDeceased: boolean;
  photo: string;
  mobile?: string;
  email?: string;
};
