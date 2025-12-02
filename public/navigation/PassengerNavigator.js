import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TripsListScreen from '../screens/passenger/TripsListScreen';
import TripDetailScreen from '../screens/passenger/TripDetailScreen';
import RideHistoryScreen from '../screens/passenger/RideHistoryScreen';
import RideStatusScreen from "../screens/passenger/RideStatusScreen";


const Stack = createNativeStackNavigator();
export default function PassengerNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name='Trips' component={TripsListScreen} />
      <Stack.Screen name='TripDetail' component={TripDetailScreen} />
      <Stack.Screen name='RideHistory' component={RideHistoryScreen} />
        <Stack.Screen name="RideStatus" component={RideStatusScreen} />

    </Stack.Navigator>
  );
}
