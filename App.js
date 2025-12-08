import './public/TelemetryTask'; // ensures TaskManager task is defined
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './public/context/AuthContext';
import DriverNavigator from './public/navigation/DriverNavigator';
import { StatusBar } from 'expo-status-bar';

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <DriverNavigator />
      </NavigationContainer>
      <StatusBar style='auto' />
    </AuthProvider>
  );
}
