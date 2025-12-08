import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DriverDashboard from '../screens/driver/DriverDashboard';
import TelemetrySender from '../screens/driver/TelemetrySender';
import DriverLiveMap from '../screens/driver/DriverLiveMap';
import DriverPassengerList from '../screens/driver/DriverPassengerList';

const Stack = createNativeStackNavigator();
export default function DriverNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName='DriverDashboard'>
      <Stack.Screen name='DriverDashboard' component={DriverDashboard} />
      <Stack.Screen name='Telemetry' component={TelemetrySender} />
      <Stack.Screen name='DriverLiveMap' component={DriverLiveMap} />
      <Stack.Screen name='DriverPassengerList' component={DriverPassengerList} />
    </Stack.Navigator>
  );
}