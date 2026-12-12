import { beforeEach } from "vitest";
import { mockDeep, mockReset } from "vitest-mock-extended";

export const trafficDb = mockDeep<any>();

beforeEach(() => {
  mockReset(trafficDb);
});
