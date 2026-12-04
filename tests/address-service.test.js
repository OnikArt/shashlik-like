import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAddress, validateDeliveryAddress } from "../server/address-service.js";

test('formatted addresses retain one city and preserve numbered street names',()=>{
 const first=validateDeliveryAddress('Воронеж, Московский проспект, 114');
 assert.equal(first.formattedAddress,'Воронеж, Московский проспект, 114');
 assert.equal(validateDeliveryAddress(first.formattedAddress).formattedAddress,first.formattedAddress);
 const numbered=validateDeliveryAddress('Воронеж, улица 9 Января, 300А');
 assert.equal(numbered.street,'улица 9 Января');assert.equal(numbered.house,'300А');
 assert.equal(validateDeliveryAddress('Воронежская улица, 9').street,'Воронежская улица');
});

test("delivery address requires a house", () => {
  assert.throws(() => validateDeliveryAddress("улица Ленина"), /номер дома/i);
});

test("delivery address is normalized into separate fields", () => {
  const result = validateDeliveryAddress("  ул. Ленина,   д. 12А ");
  assert.equal(result.city, "Воронеж");
  assert.equal(result.house.toLocaleLowerCase("ru-RU"), "12а");
  assert.match(result.formattedAddress, /^Воронеж,/);
  assert.equal(result.deliverable, true);
});

test("explicit address outside Voronezh is rejected", () => {
  assert.throws(() => validateDeliveryAddress("г. Москва, ул. Тверская, 1"), /только по Воронежу/i);
});

test("normalizer strips control characters and duplicate spaces", () => {
  assert.equal(normalizeAddress(" ул.  Ленина,\n 1 "), "ул. Ленина, 1");
});

