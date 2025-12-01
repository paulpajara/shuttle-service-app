import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DriverPassengerList from './DriverPassengerList';
import { mockTrip, mockPassengers } from '../../mocks/passengers';

const Stack = createNativeStackNavigator();

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, info: null };
  }
  componentDidCatch(error, info) {
    this.setState({ error, info });
    console.error('ErrorBoundary caught', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <SafeAreaView style={{ flex: 1, padding: 20, backgroundColor: '#fff' }}>
          <Text style={{ fontWeight: '700', fontSize: 18, marginBottom: 8, color: '#c0392b' }}>Preview Error</Text>
          <Text>{String(this.state.error)}</Text>
          <Text style={{ marginTop: 10, color: '#666' }}>{this.state.info?.componentStack}</Text>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

export default function DriverPassengerListPreview() {
  useEffect(() => {
    console.log('DriverPassengerListPreview mounted');
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f7f7f7' }}>
      <View style={{ padding: 12, backgroundColor: '#3d2fff' }}>
        <Text style={{ color: 'white', fontWeight: '700' }}>DriverPassengerList Preview</Text>
      </View>
      <ErrorBoundary>
        <View style={{ flex: 1, padding: 12 }}>
          <Text style={{ marginBottom: 8 }}>Press the button to mount the component below. This confirms the preview UI is rendering.</Text>
          <MountDriverPassengerListButton />
        </View>
      </ErrorBoundary>
    </SafeAreaView>
  );
}

function MountDriverPassengerListButton() {
  const [mounted, setMounted] = useState(false);

  return (
    <View style={{ flex: 1 }}>
      {!mounted && (
        <TouchableOpacity
          onPress={() => {
            console.log('Mount button pressed');
            setMounted(true);
          }}
          style={{ backgroundColor: '#2d9cdb', padding: 12, borderRadius: 6 }}
        >
          <Text style={{ color: 'white', fontWeight: '700', textAlign: 'center' }}>Show DriverPassengerList</Text>
        </TouchableOpacity>
      )}

      {mounted && (
        <View style={{ flex: 1, marginTop: 12 }}>
          <NavigationContainer independent={true}>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="DriverPassengerListPreview">
                {(props) => (
                  <DriverPassengerList
                    {...props}
                    forceMock={true}
                    mockTrip={mockTrip}
                    mockPassengers={mockPassengers}
                  />
                )}
              </Stack.Screen>
            </Stack.Navigator>
          </NavigationContainer>
        </View>
      )}
    </View>
  );
}
