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

    def test_student_portal_login(self):
        """Test student portal login"""
        success, response = self.run_test(
            "Student Portal Login",
            "POST",
            "student-portal/login",
            200,
            data={"email": "9800000000", "password": "9800000000"},
            auth_required=False
        )
        if success and 'data' in response:
            self.student_token = response['data'].get('access_token')
            self.log(f"✅ Student login successful, token obtained")
            return True
        return False

    def test_student_portal_endpoints(self):
        """Test student portal endpoints"""
        results = []
        
        # Store original token and use student token
        original_token = self.token
        if hasattr(self, 'student_token'):
            self.token = self.student_token
        
        # Dashboard
        success, _ = self.run_test("Student Dashboard", "GET", "student-portal/dashboard", 200)
        results.append(success)
        
        # Attendance
        success, _ = self.run_test("Student Attendance", "GET", "student-portal/attendance", 200)
        results.append(success)
        
        # Fees
        success, _ = self.run_test("Student Fees", "GET", "student-portal/fees", 200)
        results.append(success)
        
        # Results
        success, _ = self.run_test("Student Results", "GET", "student-portal/results", 200)
        results.append(success)
        
        # Available Exams
        success, _ = self.run_test("Student Available Exams", "GET", "student-portal/exams", 200)
        results.append(success)
        
        # Restore original token
        self.token = original_token
        
        return all(results)

    def test_questions_endpoints(self):
        """Test question bank endpoints"""
        results = []
        
        # List questions
        success, response = self.run_test("List Questions", "GET", "questions", 200)
        results.append(success)
        
        # Create question
        question_data = {
            "text": "What is the capital of India?",
            "option_a": "Mumbai",
            "option_b": "Delhi",
            "option_c": "Kolkata",
            "option_d": "Chennai",
            "correct_option": "b",
            "marks": 1,
            "negative_marks": 0.25,
            "difficulty": "easy",
            "subject": "General Knowledge",
            "topic": "Geography"
        }
        success, response = self.run_test("Create Question", "POST", "questions", 200, question_data)
        results.append(success)
        
        return all(results)

    def test_exams_endpoints(self):
        """Test exam engine endpoints"""
        results = []
        
        # List exams
        success, response = self.run_test("List Exams", "GET", "exams", 200)
        results.append(success)
        
        # Get questions for exam creation
        success, questions_response = self.run_test("Get Questions for Exam", "GET", "questions?limit=5", 200)
        results.append(success)
        
        if success and questions_response.get('data'):
            question_ids = [q['id'] for q in questions_response['data'][:3]]
            
            # Create exam
            exam_data = {
                "title": "Test Mock Exam",
                "exam_type": "mock_exam",
                "duration_minutes": 30,
                "total_marks": 3,
                "passing_marks": 2,
                "question_ids": question_ids,
                "is_active": True,
                "scheduled_date": "2025-01-15"
            }
            success, exam_response = self.run_test("Create Exam", "POST", "exams", 200, exam_data)
            results.append(success)
            
            if success and exam_response.get('data'):
                exam_id = exam_response['data']['id']
                
                # Test exam submission with student token
                if hasattr(self, 'student_token'):
                    original_token = self.token
                    self.token = self.student_token
                    
                    # Take exam
                    success, take_response = self.run_test("Take Exam", "GET", f"exams/{exam_id}/take", 200)
                    results.append(success)
                    
                    # Submit exam
                    if success and take_response.get('data', {}).get('questions'):
                        answers = {}
                        for q in take_response['data']['questions'][:2]:  # Answer first 2 questions
                            answers[q['id']] = 'a'  # Just pick option 'a'
                        
                        submit_data = {"answers": answers}
                        success, _ = self.run_test("Submit Exam", "POST", f"exams/{exam_id}/submit", 200, submit_data)
                        results.append(success)
                    
                    # Restore admin token
                    self.token = original_token
        
        return all(results)

    def test_dps_endpoints(self):
        """Test DPS (Daily Practice Session) endpoints"""
        results = []
        
        # List DPS sessions
        success, _ = self.run_test("List DPS Sessions", "GET", "dps", 200)
        results.append(success)
        
        # Get today's DPS (with student token)
        if hasattr(self, 'student_token'):
            original_token = self.token
            self.token = self.student_token
            
            success, dps_response = self.run_test("Today's DPS", "GET", "dps/today", 200)
            results.append(success)
            
            # Restore admin token
            self.token = original_token
        
        return all(results)

    def test_pdf_receipt(self):
        """Test PDF receipt generation"""
        # First create a fee payment to get a payment ID
        student_data = {
            "name": "Receipt Test Student",
            "mobile": "9999999999",
            "email": "receipt@test.com",
            "target_exam": "Army GD"
        }
        success, student_response = self.run_test("Create Student for Receipt", "POST", "students", 200, student_data)
        
        if success and student_response.get('data'):
            student_id = student_response['data']['id']
            
            # Create fee payment
            fee_data = {
                "student_id": student_id,
                "amount": 1000,
                "payment_method": "cash",
                "notes": "Test payment for PDF receipt"
            }
            success, payment_response = self.run_test("Create Fee Payment", "POST", "fees/collect", 200, fee_data)
            
            if success and payment_response.get('data'):
                payment_id = payment_response['data']['id']
                
                # Test PDF generation (expect 200 with PDF content)
                url = f"{self.base_url}/api/receipt/{payment_id}/pdf"
                headers = {'Authorization': f'Bearer {self.token}'}
                
                try:
                    response = requests.get(url, headers=headers)
                    if response.status_code == 200 and response.headers.get('content-type') == 'application/pdf':
                        self.tests_run += 1
                        self.tests_passed += 1
                        self.log("✅ PDF Receipt Generation - Status: 200", "PASS")
                        return True
                    else:
                        self.tests_run += 1
                        self.log(f"❌ PDF Receipt Generation - Expected PDF, got {response.status_code}", "FAIL")
                        return False
                except Exception as e:
                    self.tests_run += 1
                    self.log(f"❌ PDF Receipt Generation - Error: {str(e)}", "ERROR")
                    return False
        
        return False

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
        
        # Test student portal login
        self.log("\n👨‍🎓 Testing Student Portal Login...")
        self.test_student_portal_login()
        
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
        
        # Test Phase 2 features
        self.log("\n🎯 Testing Question Bank...")
        self.test_questions_endpoints()
        
        self.log("\n📝 Testing Exam Engine...")
        self.test_exams_endpoints()
        
        self.log("\n📅 Testing DPS System...")
        self.test_dps_endpoints()
        
        self.log("\n👨‍🎓 Testing Student Portal...")
        self.test_student_portal_endpoints()
        
        self.log("\n📄 Testing PDF Receipt Generation...")
        self.test_pdf_receipt()
        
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