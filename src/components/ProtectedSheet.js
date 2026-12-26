import React, { createContext, useContext, useLayoutEffect, useState } from 'react';
import { BackHandler, View, StyleSheet } from 'react-native';

const SheetContext = createContext(null);

// Native modal dialogs have their own Android window. Keep protected
// sheets inside the activity that carries FLAG_SECURE.
export function SheetHost({ children }) {
  const [sheet, setSheet] = useState(null);
  return (
    <SheetContext.Provider value={setSheet}>
      <View
        collapsable={false}
        style={{ flex: 1 }}
        importantForAccessibility={sheet ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
      {sheet && <View style={StyleSheet.absoluteFill}>{sheet}</View>}
    </SheetContext.Provider>
  );
}

export function ProtectedSheet({ children, onClose }) {
  const publish = useContext(SheetContext);
  useLayoutEffect(() => {
    publish(children);
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => {
      handler.remove();
      publish(null);
    };
  }, [children, onClose, publish]);
  return null;
}
