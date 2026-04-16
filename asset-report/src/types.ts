export interface Asset {
  id: number;
  itemName: string;
  fileName: string;
  description: string;
  pageCount: number | null;
  isPdf: boolean;
  publicLink: string | null;
}

export interface AssetEntity {
  id: number;
  identifier: string;
  properties: Record<string, Record<string, unknown>>;
  systemProperties: {
    id: number;
    identifier: string;
    createdBy: number;
    createdOn: string;
    modifiedBy: number;
    modifiedOn: string;
  };
}

export interface SearchResult {
  items: AssetEntity[];
  totalCount: number;
  offset: number;
}

export interface ComponentConfig {
  title?: string;
  definitionName?: string;
  searchIdentifier?: string;
}

export interface NotifierApi {
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
  notifyWarning: (message: string) => void;
  notifyInfo: (message: string) => void;
}

export interface SearchApi {
  updateQuery: (searchIdentifier: string, query: string) => void;
  addFilters: (searchIdentifier: string, filters: unknown[]) => void;
  updateFullTextFilter: (searchIdentifier: string, text: string) => void;
  clearFullTextFilter: (searchIdentifier: string) => void;
  getEventSearchIdentifier: (searchIdentifier: string) => string;
  activate: (searchIdentifier: string) => void;
  addListener: (
    searchIdentifier: string,
    eventName: string,
    listener: (payload: unknown) => boolean | void
  ) => () => void;
}

export interface SelectionApi {
  addToSelection: (
    ids: number[],
    selectionPoolIdentifier: string,
    subPoolId?: number
  ) => void;
  removeFromSelection: (
    ids: number[],
    selectionPoolIdentifier: string,
    subPoolId?: number
  ) => void;
  clearSelection: (
    selectionPoolIdentifier: string,
    subPoolId?: number,
    definitionNames?: string[]
  ) => void;
}

export interface DetailsApi {
  setEntitySource: (identifier: string, entityId: number) => void;
}

export interface ExternalApi {
  search: SearchApi;
  notifier: NotifierApi;
  selection: SelectionApi;
  details: DetailsApi;
}

export interface ExternalUser {
  id: number;
  username: string;
  email: string;
  userGroups: number[];
}

export type ModalOperationConfig = {
  name: string;
  id: string;
  label: string;
  displayType?: "link" | "default" | "primary" | "secondary" | "none";
  className?: string;
  onValidate?: () => boolean | Promise<boolean>;
  onClick?: (event?: unknown) => void | Promise<void>;
  onMouseOver?: (event?: unknown) => void | Promise<void>;
  onContextMenu?: (event?: unknown) => void | Promise<void>;
};

export interface ExternalOptions {
  entityId?: number;
  culture?: string;
  setModalOperations?: (operations: ModalOperationConfig[]) => void;
}

export interface IconHelper {
  insertContentHubIconInElement: (
    icon: string,
    htmlElement: HTMLElement
  ) => Promise<void>;
}

export interface EntityData {
  systemProperties: {
    id: number;
    identifier: string;
    createdBy: number;
    createdOn?: string;
    modifiedBy?: number;
    modifiedOn?: string;
  };
  properties: Record<string, Record<string, unknown>>;
  relations: Record<string, number[]>;
  permissions: Record<string, boolean | undefined>;
  renditions: Record<string, string[]>;
  setPropertyValue: (
    propertyName: string,
    value: unknown,
    culture?: string
  ) => void;
  setRelatedIds: (
    relationName: string,
    entityIds: number[],
    role?: number
  ) => void;
}

export interface ThemeObject {
  palette: {
    primary: {
      main: string;
      light: string;
      dark: string;
    };
    secondary: {
      main: string;
      light: string;
      dark: string;
    };
    error: {
      main: string;
    };
    warning: {
      main: string;
    };
    info: {
      main: string;
    };
    success: {
      main: string;
    };
  };
}

export interface RenderContext {
  name: string;
  theme: ThemeObject;
  client: any;
  config: ComponentConfig;
  api: ExternalApi;
  entity: EntityData | null;
  user: ExternalUser;
  options: ExternalOptions;
  icon: IconHelper;
}

export type ClientBuilder = (constructor: any) => any;
