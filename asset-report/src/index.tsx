import React from "react";
import ReactDOM from "react-dom";
import AssetReportTable from "./AssetReportTable";
import { RenderContext } from "./types";

type ModalOperationConfig = {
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

export default function createExternalRoot(container: HTMLElement) {
  return {
    render(context: RenderContext & { options?: { setModalOperations?: (ops: ModalOperationConfig[]) => void; entityId?: number } }) {
      const client = context.client;
      const notifier = context.api?.notifier;
      const setModalOperations = context.options?.setModalOperations;

      if (!client) {
        container.innerHTML = `
          <div style="padding: 20px; color: #d32f2f; text-align: center;">
            <p>Error: Content Hub client is not available.</p>
            <p>Please ensure the component is properly configured.</p>
          </div>
        `;
        return;
      }

      // Set up modal operations if available (when used as search action)
      if (setModalOperations) {
        const closeButtonConfig: ModalOperationConfig = {
          name: "close",
          id: "close",
          label: "Close",
          displayType: "primary",
          onClick: () => {
            if (notifier) {
              notifier.notifyInfo("Report closed");
            }
          },
        };

        setModalOperations([closeButtonConfig]);
      }

      const defaultNotifier = {
        notifySuccess: (msg: string) => {},
        notifyError: (msg: string) => {},
        notifyWarning: (msg: string) => {},
        notifyInfo: (msg: string) => {},
      };

      const defaultTheme = {
        palette: {
          primary: { main: "#1976d2" }
        }
      };

      ReactDOM.render(
        <AssetReportTable
          client={client}
          config={context.config || {}}
          notifier={notifier || defaultNotifier}
          theme={context.theme || defaultTheme as any}
        />,
        container
      );
    },

    unmount() {
      ReactDOM.unmountComponentAtNode(container);
    },
  };
}
