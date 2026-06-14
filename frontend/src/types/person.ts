export type Person = {
  id: number;
  fatherId?: number;
  fullName: string;
  photo?: string;
  profession?: string;
  generationLevel: number;
  address: {
    country?: string;
    district: string;
    municipality: string;
    ward?: string | number;
    tole?: string;
  };
  gender: "Male" | "Female";
  dob: string;
  mobile?: string;
  email?: string;
  maritalStatus?: "Single" | "Married" | "Divorced" | "Widowed";
  spouseName?: string;
  extraDetails?: string;
  isDeceased: boolean;
};
