import json
import boto3
import uuid
from boto3.dynamodb.conditions import Key
from datetime import datetime
from botocore.exceptions import ClientError

# Initialize DynamoDB resources
dynamodb = boto3.resource('dynamodb')
user_table = dynamodb.Table('users')
apps_table = dynamodb.Table('applications')

# S3 scheme catalogue (source of truth for valid schemeIds)
s3_client = boto3.client('s3', region_name='ap-south-1')
SCHEMES_BUCKET = 'civic-bridge-schemes-122992137354-ap-south-1-an'
SCHEMES_OBJECT_KEY = 'schemes.json'


def fetch_schemes_catalogue():
    """Load and parse the authoritative scheme catalogue from S3."""
    response = s3_client.get_object(Bucket=SCHEMES_BUCKET, Key=SCHEMES_OBJECT_KEY)
    raw = response['Body'].read().decode('utf-8')
    parsed = json.loads(raw)
    if not isinstance(parsed, list):
        raise ValueError('schemes.json must contain a JSON array')
    for index, scheme in enumerate(parsed):
        if not isinstance(scheme, dict):
            raise ValueError(f'schemes.json[{index}] must be an object')
        scheme_id = scheme.get('schemeId')
        scheme_name = scheme.get('schemeName')
        if not isinstance(scheme_id, str) or not scheme_id.strip():
            raise ValueError(
                f'schemes.json[{index}] must contain a non-empty string schemeId'
            )
        if not isinstance(scheme_name, str) or not scheme_name.strip():
            raise ValueError(
                f'schemes.json[{index}] must contain a non-empty string schemeName'
            )
    return parsed


def lambda_handler(event, context):
    # Log incoming request for debugging in CloudWatch
    print(f"Path: {event.get('requestContext', {}).get('http', {}).get('path')}, Method: {event.get('requestContext', {}).get('http', {}).get('method')}")
    
    method = event.get('requestContext', {}).get('http', {}).get('method', 'POST')
    path = event.get('requestContext', {}).get('http', {}).get('path', '')
    
    try:
        # --- ROUTE: APPLICATIONS (/applications) ---
        if 'applications' in path:
            # POST /applications: Create a new scheme application
            if method == 'POST':
                try:
                    body = json.loads(event.get('body') or '{}')
                except (TypeError, json.JSONDecodeError):
                    return {
                        "statusCode": 400,
                        "body": json.dumps({"error": "Request body must be valid JSON"})
                    }

                if not isinstance(body, dict):
                    return {
                        "statusCode": 400,
                        "body": json.dumps({"error": "Request body must be a JSON object"})
                    }

                user_id = body.get('userId')
                scheme_id = body.get('schemeId')

                if not isinstance(user_id, str) or not user_id.strip():
                    return {
                        "statusCode": 400,
                        "body": json.dumps({"error": "userId is required and must be a non-empty string"})
                    }
                if not isinstance(scheme_id, str) or not scheme_id.strip():
                    return {
                        "statusCode": 400,
                        "body": json.dumps({"error": "schemeId is required and must be a non-empty string"})
                    }

                user_id = user_id.strip()
                scheme_id = scheme_id.strip()

                try:
                    catalogue = fetch_schemes_catalogue()
                except ClientError as e:
                    print(f"S3 error loading schemes catalogue: {e}")
                    return {
                        "statusCode": 503,
                        "body": json.dumps({"error": "Scheme catalogue temporarily unavailable"})
                    }
                except (ValueError, json.JSONDecodeError, UnicodeDecodeError) as e:
                    print(f"Catalogue parse error: {e}")
                    return {
                        "statusCode": 502,
                        "body": json.dumps({"error": "Scheme catalogue is malformed"})
                    }
                except Exception as e:
                    print(f"Unexpected error loading schemes catalogue: {e}")
                    return {
                        "statusCode": 500,
                        "body": json.dumps({"error": "Failed to load scheme catalogue"})
                    }

                matched = next(
                    (
                        scheme
                        for scheme in catalogue
                        if scheme.get('schemeId') == scheme_id
                    ),
                    None,
                )
                if matched is None:
                    return {
                        "statusCode": 400,
                        "body": json.dumps({"error": f"Unknown schemeId: {scheme_id}"})
                    }

                # Canonical name from catalogue (client-supplied schemeName is ignored)
                scheme_name = matched['schemeName'].strip()

                app_id = f"APP#{str(uuid.uuid4())[:8]}"
                
                item = {
                    'applicationId': app_id, 
                    'userId': user_id,
                    'schemeId': scheme_id,
                    'schemeName': scheme_name,
                    'status': 'PENDING',
                    'createdAt': datetime.now().isoformat() 
                }
                apps_table.put_item(Item=item)
                return {
                    "statusCode": 201, 
                    "body": json.dumps({"message": "Application created!", "id": app_id})
                }
            
            # GET /applications?userId=... : List all applications for a user
            elif method == 'GET':
                params = event.get('queryStringParameters', {}) or {}
                u_id = params.get('userId')
                
                if not u_id:
                    return {"statusCode": 400, "body": json.dumps({"error": "userId required"})}
                
                # Query using the CLEAN userId-index
                response = apps_table.query(
                    IndexName='userId-index',
                    KeyConditionExpression=Key('userId').eq(u_id)
                )
                return {
                    "statusCode": 200, 
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps(response.get('Items', []))
                }

            return {
                "statusCode": 405,
                "headers": {"Allow": "GET, POST", "Content-Type": "application/json"},
                "body": json.dumps({"error": "Method not allowed. Use GET or POST on /applications."})
            }

        # --- ROUTE: USER REGISTRATION (/register) ---
        else:
            # GET /register?phone=... : Find a user by phone
            if method == 'GET':
                params = event.get('queryStringParameters', {}) or {}
                phone = params.get('phone')
                
                response = user_table.query(
                    IndexName='phone-index',
                    KeyConditionExpression=Key('phone').eq(phone)
                )
                
                if response.get('Items'):
                    return {"statusCode": 200, "body": json.dumps(response['Items'][0])}
                return {"statusCode": 404, "body": json.dumps({"message": "User not found"})}

            # POST /register: Create a new user profile
            elif method == 'POST':
                body = json.loads(event.get('body', '{}'))
                u_id = f"USER#{str(uuid.uuid4())[:8]}"
                
                user_item = {
                    'userId': u_id,
                    'phone': str(body['phone']),
                    'name': body['name'],
                    'language': body.get('language', 'en')
                }
                user_table.put_item(Item=user_item)
                return {
                    "statusCode": 201, 
                    "body": json.dumps({"message": "User registered!", "userId": u_id})
                }

            return {
                "statusCode": 405,
                "headers": {"Allow": "GET, POST", "Content-Type": "application/json"},
                "body": json.dumps({"error": "Method not allowed. Use GET or POST on /register."})
            }

    except Exception as e:
        print(f"Error: {str(e)}")
        return {
            "statusCode": 500, 
            "body": json.dumps({"error": str(e)})
        }
