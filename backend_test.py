#!/usr/bin/env python3
"""
Backend API Testing for Lakshya Defence Academy
Tests all backend endpoints with proper authentication
"""

import requests
import sys
import json
from datetime import datetime

class LakshyaAPITester:
    def __init__(self, base_url="https://lda-admin-portal.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.cookies = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log(self, message, level="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_required=True):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, cookies=self.cookies)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, cookies=self.cookies)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, cookies=self.cookies)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers, cookies=self.cookies)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, cookies=self.cookies)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}", "PASS")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "FAIL")
                self.log(f"   Response: {response.text[:200]}", "FAIL")
                self.failed_tests.append({
                    "test": name,
                    "endpoint": endpoint,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}", "ERROR")
            self.failed_tests.append({
                "test": name,
                "endpoint": endpoint,
                "error": str(e)
            })
            return False, {}

    def test_config(self):
        """Test app configuration endpoint"""
        return self.run_test("App Config", "GET", "config", 200, auth_required=False)

    def test_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@lda.com", "password": "Admin@123"},
            auth_required=False
        )
        if success and 'data' in response:
            self.token = response['data'].get('access_token')
            self.log(f"✅ Login successful, token obtained")
            return True
        return False

    def test_auth_me(self):
        """Test get current user"""
        return self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_students_endpoints(self):
        """Test student management endpoints"""
        results = []
        
        # List students
        success, response = self.run_test("List Students", "GET", "students", 200)
        results.append(success)
        
        # Create student
        student_data = {
            "name": "Test Student",
            "mobile": "9876543210",
            "email": "test@example.com",
            "target_exam": "Army GD"
        }
        success, response = self.run_test("Create Student", "POST", "students", 200, student_data)
        results.append(success)
        
        student_id = None
        if success and 'data' in response:
            student_id = response['data'].get('id')
        
        # Get specific student
        if student_id:
            success, _ = self.run_test("Get Student", "GET", f"students/{student_id}", 200)
            results.append(success)
        
        return all(results)

    def test_courses_endpoints(self):
        """Test course management endpoints"""
        results = []
        
        # List courses
        success, _ = self.run_test("List Courses", "GET", "courses", 200)
        results.append(success)
        
        # Public courses
        success, _ = self.run_test("Public Courses", "GET", "courses/public", 200, auth_required=False)
        results.append(success)
        
        return all(results)

    def test_batches_endpoints(self):
        """Test batch management endpoints"""
        success, _ = self.run_test("List Batches", "GET", "batches", 200)
        return success

    def test_fees_endpoints(self):
        """Test fee management endpoints"""
        results = []
        
        # Get defaulters
        success, _ = self.run_test("Fee Defaulters", "GET", "fees/defaulters", 200)
        results.append(success)
        
        # Test fee collection (this might fail if no valid student_id)
        fee_data = {
            "student_id": "test-id",
            "amount": 1000,
            "payment_method": "cash"
        }
        success, _ = self.run_test("Collect Fee", "POST", "fees/collect", 404, fee_data)  # Expect 404 for invalid student
        results.append(success)
        
        return all(results)

    def test_alumni_endpoints(self):
        """Test alumni/success wall endpoints"""
        results = []
        
        # Public alumni
        success, _ = self.run_test("Public Alumni", "GET", "alumni/public", 200, auth_required=False)
        results.append(success)
        
        # Admin alumni list
        success, _ = self.run_test("List Alumni", "GET", "alumni", 200)
        results.append(success)
        
        return all(results)

    def test_leads_endpoints(self):
        """Test leads/CRM endpoints"""
        results = []
        
        # Create lead (public endpoint)
        lead_data = {
            "name": "Test Lead",
            "mobile": "9876543210",
            "interested_course": "Army GD",
            "source": "website"
        }
        success, _ = self.run_test("Create Lead", "POST", "leads", 200, lead_data, auth_required=False)
        results.append(success)
        
        # List leads (admin)
        success, _ = self.run_test("List Leads", "GET", "leads", 200)
        results.append(success)
        
        return all(results)

    def test_analytics_endpoints(self):
        """Test analytics dashboard"""
        success, _ = self.run_test("Dashboard Analytics", "GET", "analytics/dashboard", 200)
        return success

    def test_settings_endpoints(self):
        """Test settings endpoints"""
        results = []
        
        # Public settings
        success, _ = self.run_test("Public Settings", "GET", "settings/public", 200, auth_required=False)
        results.append(success)
        
        # Admin settings
        success, _ = self.run_test("Admin Settings", "GET", "settings", 200)
        results.append(success)
        
        return all(results)

    def run_all_tests(self):
        """Run comprehensive backend API tests"""
        self.log("🚀 Starting Lakshya Defence Academy Backend API Tests")
        self.log(f"Base URL: {self.base_url}")
        
        # Test basic endpoints first
        self.log("\n📋 Testing Basic Endpoints...")
        self.test_config()
        
        # Test authentication
        self.log("\n🔐 Testing Authentication...")
        if not self.test_login():
            self.log("❌ Login failed - cannot proceed with authenticated tests", "ERROR")
            return False
        
        self.test_auth_me()
        
        # Test all modules
        self.log("\n👥 Testing Student Management...")
        self.test_students_endpoints()
        
        self.log("\n📚 Testing Course Management...")
        self.test_courses_endpoints()
        
        self.log("\n🎓 Testing Batch Management...")
        self.test_batches_endpoints()
        
        self.log("\n💰 Testing Fee Management...")
        self.test_fees_endpoints()
        
        self.log("\n🏆 Testing Alumni/Success Wall...")
        self.test_alumni_endpoints()
        
        self.log("\n📞 Testing Leads/CRM...")
        self.test_leads_endpoints()
        
        self.log("\n📊 Testing Analytics...")
        self.test_analytics_endpoints()
        
        self.log("\n⚙️ Testing Settings...")
        self.test_settings_endpoints()
        
        # Print summary
        self.log(f"\n📊 Test Summary:")
        self.log(f"   Total Tests: {self.tests_run}")
        self.log(f"   Passed: {self.tests_passed}")
        self.log(f"   Failed: {self.tests_run - self.tests_passed}")
        self.log(f"   Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            self.log(f"\n❌ Failed Tests:")
            for test in self.failed_tests:
                error_msg = test.get('error', f"Status {test.get('actual')} != {test.get('expected')}")
                self.log(f"   - {test['test']}: {error_msg}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = LakshyaAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())