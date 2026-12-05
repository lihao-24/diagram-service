import { getDatabase } from "@/lib/db/connection";
import { createDiagramRepository } from "@/lib/db/repository";

export { createDiagramRepository };

export function getDiagramRepository() {
  return createDiagramRepository(getDatabase());
}
