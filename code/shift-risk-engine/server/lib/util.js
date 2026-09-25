'use strict';

function or(value, fallback) {
  return value || fallback;
}

function nameOf(person, fallback) {
  return person ? person.name : fallback;
}

function emailOf(person) {
  return person ? person.email : null;
}

function employeeIdOf(person) {
  return person ? person.employeeId : null;
}

module.exports = { or, nameOf, emailOf, employeeIdOf };
