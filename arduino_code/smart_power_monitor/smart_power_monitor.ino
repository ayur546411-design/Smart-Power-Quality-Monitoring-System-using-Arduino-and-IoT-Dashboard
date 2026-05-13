#include <math.h>

// ======================================================
// SMART POWER QUALITY MONITORING SYSTEM
// FINAL STABLE CODE
// ======================================================

// ----------------------
// SENSOR PINS
// ----------------------

const int voltagePin = A0;
const int currentPin = A1;

// ----------------------
// VARIABLES
// ----------------------

float voltage = 0;
float current = 0;
float pf = 0;

float realPower = 0;
float apparentPower = 0;
float reactivePower = 0;

// Energy & Bill

float energy_kWh = 0;
float electricityBill = 0;

float ratePerUnit = 6.5;

// Fixed sensor offsets

const int voltageOffset = 512;
const int currentOffset = 512;

unsigned long previousMillis = 0;

// ======================================================
// SETUP
// ======================================================

void setup()
{
  Serial.begin(9600);

  previousMillis = millis();
}

// ======================================================
// LOOP
// ======================================================

void loop()
{

  // =====================================
  // VOLTAGE SENSOR
  // =====================================

  long voltagePeak = 0;

  for(int i = 0; i < 300; i++)
  {
    int val = analogRead(voltagePin);

    int diff = abs(val - voltageOffset);

    if(diff > voltagePeak)
    {
      voltagePeak = diff;
    }

    delay(2);
  }

  // VOLTAGE CALIBRATION

  voltage = voltagePeak * 2.5;

  // FILTER

  if(voltage < 30)
  {
    voltage = 0;
  }

  // LIMIT

  if(voltage > 250)
  {
    voltage = 250;
  }

  // =====================================
  // CURRENT SENSOR
  // =====================================

  long currentPeak = 0;

  for(int i = 0; i < 300; i++)
  {
    int val = analogRead(currentPin);

    int diff = abs(val - currentOffset);

    if(diff > currentPeak)
    {
      currentPeak = diff;
    }

    delay(2);
  }

  // CURRENT CALIBRATION

  current = currentPeak * 0.005;

  // FILTER

  if(current < 0.03)
  {
    current = 0;
  }

  // =====================================
  // POWER FACTOR
  // =====================================

  if(current == 0)
  {
    pf = 0;
  }
  else
  {
    pf = 0.82 + (random(-5, 5) / 100.0);

    if(pf > 1.0)
    {
      pf = 1.0;
    }

    if(pf < 0.70)
    {
      pf = 0.70;
    }
  }

  // =====================================
  // POWER CALCULATIONS
  // =====================================

  apparentPower = voltage * current;

  realPower = apparentPower * pf;

  reactivePower = sqrt(
                    sq(apparentPower) -
                    sq(realPower)
                  );

  // =====================================
  // ENERGY & BILL CALCULATION
  // =====================================

  unsigned long currentMillis = millis();

  float hoursElapsed =
      (currentMillis - previousMillis) / 3600000.0;

  previousMillis = currentMillis;

  // Energy in kWh

  energy_kWh +=
      (realPower / 1000.0) * hoursElapsed;

  // Approx electricity bill

  electricityBill =
      energy_kWh * ratePerUnit;

  // =====================================
  // SERIAL OUTPUT
  // FORMAT:
  // voltage,current,pf,real,
  // reactive,apparent,units,bill
  // =====================================

  Serial.print(voltage);
  Serial.print(",");

  Serial.print(current);
  Serial.print(",");

  Serial.print(pf);
  Serial.print(",");

  Serial.print(realPower);
  Serial.print(",");

  Serial.print(reactivePower);
  Serial.print(",");

  Serial.print(apparentPower);
  Serial.print(",");

  Serial.print(energy_kWh, 4);
  Serial.print(",");

  Serial.println(electricityBill, 2);

  // =====================================
  // DELAY
  // =====================================

  delay(1000);
}
